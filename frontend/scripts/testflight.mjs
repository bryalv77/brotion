// Local EAS iOS build + automatic TestFlight deploy.
// Usage: pnpm testflight [--minor | --major | --version X.Y.Z] [--profile production] [--no-upload] [--submit=altool|eas]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const appJsonPath = join(root, 'app.json');
const args = process.argv.slice(2);

function fail(msg) {
  console.error(`testflight: ${msg}`);
  process.exit(1);
}

function getFlagValue(prefix) {
  const inline = args.find((a) => a.startsWith(`${prefix}=`));
  if (inline) return inline.slice(prefix.length + 1);
  const idx = args.indexOf(prefix);
  if (idx >= 0 && idx + 1 < args.length) return args[idx + 1];
  return undefined;
}

const upload = !args.includes('--no-upload');
const profile = getFlagValue('--profile') ?? 'production';
const explicitVersion = getFlagValue('--version');
const submitMode = getFlagValue('--submit'); // "altool" | "eas" | undefined (auto)

// 1. Validate app.json and tooling before anything slow
if (!existsSync(appJsonPath)) fail(`app.json not found at ${appJsonPath}`);
const originalAppJson = readFileSync(appJsonPath, 'utf8');
const appJson = JSON.parse(originalAppJson);
const expo = appJson.expo;
if (!expo?.ios?.bundleIdentifier) fail('expo.ios.bundleIdentifier missing in app.json');

try {
  execFileSync('eas', ['--version'], { stdio: 'ignore' });
} catch {
  fail('`eas` CLI not found in PATH. Install it with: npm install -g eas-cli');
}

const { ASC_KEY_ID, ASC_ISSUER_ID } = process.env;
const keyCandidates = ASC_KEY_ID
  ? [
      join(homedir(), '.appstoreconnect', 'private_keys', `AuthKey_${ASC_KEY_ID}.p8`),
      join(homedir(), 'private_keys', `AuthKey_${ASC_KEY_ID}.p8`),
      join(root, 'private_keys', `AuthKey_${ASC_KEY_ID}.p8`),
    ]
  : [];
const hasAltoolCreds = Boolean(ASC_KEY_ID && ASC_ISSUER_ID && keyCandidates.some((p) => existsSync(p)));

const uploader = submitMode ?? (hasAltoolCreds ? 'altool' : 'eas');
if (upload && uploader === 'altool') {
  if (!ASC_KEY_ID) fail('ASC_KEY_ID is not set (or pass --submit=eas to use EAS Submit)');
  if (!ASC_ISSUER_ID) fail('ASC_ISSUER_ID is not set (or pass --submit=eas to use EAS Submit)');
  if (!keyCandidates.some((p) => existsSync(p))) {
    fail(`App Store Connect API key not found at ${keyCandidates[0]}`);
  }
}

// 2. Compute next semantic version and strictly increasing build number (YYMMDDHHmm)
function nextVersion(current) {
  if (explicitVersion) {
    if (!/^\d+\.\d+\.\d+$/.test(explicitVersion)) {
      fail(`--version must be MAJOR.MINOR.PATCH, got "${explicitVersion}"`);
    }
    return explicitVersion;
  }
  const parts = String(current ?? '').split('.');
  if (parts.length !== 3 || parts.some((p) => !/^\d+$/.test(p))) {
    fail(`expo.version must be MAJOR.MINOR.PATCH, got "${current}"`);
  }
  const [major, minor, patch] = parts.map(Number);
  if (args.includes('--major')) return `${major + 1}.0.0`;
  if (args.includes('--minor')) return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

const version = nextVersion(expo.version);
const now = new Date();
const p2 = (n) => String(n).padStart(2, '0');
const tsBuild = Number(
  `${p2(now.getFullYear() % 100)}${p2(now.getMonth() + 1)}${p2(now.getDate())}${p2(now.getHours())}${p2(now.getMinutes())}`,
);
const prevBuild = Number(expo.ios.buildNumber ?? 0);
const buildNumber = String(Number.isFinite(prevBuild) && prevBuild >= tsBuild ? prevBuild + 1 : tsBuild);

const appName = String(expo.name ?? 'App').replace(/[^A-Za-z0-9_-]/g, '');
const buildDir = join(root, 'build');
mkdirSync(buildDir, { recursive: true });
const ipaPath = join(buildDir, `${appName}-${version}-${buildNumber}.ipa`);

const run = (cmd, cmdArgs, extraEnv = {}) => {
  console.log(`\n$ ${cmd} ${cmdArgs.join(' ')}`);
  try {
    execFileSync(cmd, cmdArgs, {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, ...extraEnv },
    });
  } catch {
    fail(`step failed: ${cmd} ${cmdArgs.slice(0, 3).join(' ')}`);
  }
};

// 3. Write bumped version + buildNumber to app.json for the local EAS build
console.log(`Preparing iOS TestFlight release: v${version} (build ${buildNumber})`);
expo.version = version;
expo.ios.buildNumber = buildNumber;
writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2) + '\n');

let buildSucceeded = false;
try {
  // 4. Build IPA locally with EAS
  run(
    'eas',
    [
      'build',
      '--platform',
      'ios',
      '--profile',
      profile,
      '--local',
      '--non-interactive',
      '--output',
      ipaPath,
    ],
    { EAS_BUILD_NO_EXPO_GO_WARNING: 'true' },
  );
  if (!existsSync(ipaPath)) fail(`EAS build did not produce ${ipaPath}`);
  buildSucceeded = true;
} finally {
  if (buildSucceeded) {
    // Keep the new semantic version; drop the ephemeral timestamp buildNumber.
    delete expo.ios.buildNumber;
    writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2) + '\n');
  } else {
    // Restore original app.json on failure so failed runs leave no version bump behind.
    writeFileSync(appJsonPath, originalAppJson);
  }
}

// 5. Upload IPA to TestFlight
if (upload) {
  if (uploader === 'altool') {
    run('xcrun', [
      'altool',
      '--upload-app',
      '--type',
      'ios',
      '--file',
      ipaPath,
      '--apiKey',
      ASC_KEY_ID,
      '--apiIssuer',
      ASC_ISSUER_ID,
    ]);
  } else {
    run('eas', [
      'submit',
      '--platform',
      'ios',
      '--profile',
      profile,
      '--path',
      ipaPath,
      '--non-interactive',
    ]);
  }
}

console.log(
  `\n${upload ? 'Uploaded to TestFlight' : 'Built locally (not uploaded)'}: v${version} (build ${buildNumber})\n${ipaPath}`,
);
