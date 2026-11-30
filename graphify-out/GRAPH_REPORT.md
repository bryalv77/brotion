# Graph Report - notion-clone  (2026-11-30)

## Corpus Check
- 273 files · ~99,350 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 63 file(s) not represented in the graph (top: (none) 32, .sqlite 8, .sqlite-shm 8)

## Summary
- 1764 nodes · 4708 edges · 104 communities (76 shown, 28 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 37 edges (avg confidence: 0.85)
- Token cost: 0 input · 297,143 output

## Graph Freshness
- Built from commit: `f8cd2aaf`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- PageTree.tsx
- databases.service.ts
- WorkspaceSwitcher.tsx
- backend/package.json
- react-native
- api/me.ts
- scripts
- markdown.ts
- uploads.ts
- backend/package.json
- api-types.ts
- frontend/package.json
- engine.ts
- tailwindcss
- blocks.service.ts
- routes/databases.ts
- http/types.ts
- prepare-pages.js
- compilerOptions
- KV
- registry/types.ts
- DatabaseView.tsx
- expo-constants@*
- shared/package.json
- utils/errors.ts
- request
- getAccessiblePage
- compilerOptions
- docx.ts
- register
- app.ts
- password.ts
- zod
- session.ts
- api/auth.ts
- PageDTO
- utils/errors.ts
- expo-sharing
- 7. PHASE C — DATABASE SYSTEM
- ui.tsx
- security/cookies.ts
- Editor.tsx
- devDependencies
- Notion Clone Root README
- stores/theme.ts
- export.service.ts
- pages.service.ts
- react-dom@19.3.0
- openSqliteKV
- frontend/components/db/CellEditor.tsx
- LocalStore
- [pageId].tsx
- features_plan.md
- local/databases.ts
- scripts
- adopt.service.ts
- 4. MULTI-AGENT ORCHESTRATION
- @playwright/test
- routes/auth.ts
- 6. PHASE B — BLOCK-BASED CONTENT EDITOR
- config/env.ts
- C4. Database Views
- expo
- 13. DEFINITION OF DONE
- dependencies
- release-ios.mjs
- 5. PHASE A — PAGES AND CONTENT ORGANIZATION
- 8. PHASE D — CROSS-FEATURE INTEGRATION
- Testing layers
- B2. Required Block Types
- openIdbKV
- misc.ts
- templates.spec.ts
- WorkspaceDTO
- 3. PHASE 0 — REPOSITORY DISCOVERY AND ARCHITECTURAL AUDIT
- trash.tsx
- allowBuilds
- sheets.spec.ts
- Available Actions
- react-native-svg@15.16.0
- react-native-web@0.21.4
- secureStore.web.ts
- hashPassword
- scripts
- auth.service.ts
- AGENTS.md
- api/helpers.ts
- pages.schema.ts
- useTurnstile.web.tsx
- databases.spec.ts
- expo-file-system
- expo-secure-store
- expo-linking
- metro.config.js
- expo-status-bar
- idb
- react-native-gesture-handler@~3.3.0

## God Nodes (most connected - your core abstractions)
1. `getPrisma()` - 104 edges
2. `request()` - 58 edges
3. `getAccessiblePage()` - 57 edges
4. `getLocalStore()` - 52 edges
5. `notFound()` - 41 edges
6. `react-native` - 41 edges
7. `LocalStore` - 34 edges
8. `badRequest()` - 31 edges
9. `Button()` - 29 edges
10. `Muted()` - 29 edges

## Surprising Connections (you probably didn't know these)
- `LocalDatabaseDef` --references--> `DatabaseViewDTO`  [EXTRACTED]
  frontend/lib/local/store.ts → shared/api-types.ts
- `LocalSnapshot` --references--> `BlockDTO`  [EXTRACTED]
  frontend/lib/local/store.ts → shared/api-types.ts
- `TplBlockNode` --references--> `RichText`  [EXTRACTED]
  backend/src/modules/page-templates/registry/types.ts → shared/api-types.ts
- `MenuItem` --references--> `BlockType`  [EXTRACTED]
  frontend/features/editor/SlashMenu.tsx → shared/api-types.ts
- `TplPropertyDefinition` --references--> `PropertyType`  [EXTRACTED]
  backend/src/modules/page-templates/registry/types.ts → shared/api-types.ts

## Import Cycles
- 2-file cycle: `shared/applyViewConfig.ts -> shared/index.ts -> shared/applyViewConfig.ts`

## Communities (104 total, 28 thin omitted)

### Community 0 - "PageTree.tsx"
Cohesion: 0.13
Nodes (23): MenuItem(), PageMenu(), byDate(), PageTree(), handleCreate(), PageTreeNode(), handleAddSubpage(), PageTreeProps (+15 more)

### Community 1 - "databases.service.ts"
Cohesion: 0.13
Nodes (45): getAccessiblePage(), toCommentDTO(), createComment(), deleteComment(), listComments(), loadCommentInAccessiblePage(), updateComment(), toDatabaseDTO() (+37 more)

### Community 2 - "WorkspaceSwitcher.tsx"
Cohesion: 0.18
Nodes (13): WorkspaceIndex(), WorkspaceView(), EmptyState(), workspaceIdFromPath(), WorkspaceSwitcher(), handleCreate(), useChildPages(), useCreatePage() (+5 more)

### Community 3 - "backend/package.json"
Cohesion: 0.11
Nodes (19): devDependencies, @cloudflare/workers-types@^5.20261116.1, pino-pretty@^11.3.0, prisma@^5.22.0, tsx@^4.19.2, @types/markdown-it@^14.1.2, @types/node@^22.9.0, @types/pg@8.11.6 (+11 more)

### Community 4 - "react-native"
Cohesion: 0.13
Nodes (28): AppShell(), FeaturedPages(), plainSnippet(), QuickSearch(), close(), select(), useSearchResults(), workspaceIdFromPath() (+20 more)

### Community 5 - "api/me.ts"
Cohesion: 0.50
Nodes (3): adoptLocal(), AdoptLocalRequest, AdoptLocalResponse

### Community 6 - "scripts"
Cohesion: 0.06
Nodes (37): devDependencies, concurrently@^8.2.2, eslint@^8.57.1, eslint-config-prettier@^9.1.0, prettier@^3.3.3, typescript@^5.6.3, @typescript-eslint/eslint-plugin@^7.18.0, @typescript-eslint/parser@^7.18.0 (+29 more)

### Community 7 - "markdown.ts"
Cohesion: 0.23
Nodes (12): parseByFormat(), SUPPORTED_EXTENSIONS, findInline(), inlineTokenToRichText(), md, parseMarkdown(), parseTableTokens(), parsePdf() (+4 more)

### Community 8 - "uploads.ts"
Cohesion: 0.15
Nodes (15): listAttachments(), HOST, rawRequest(), refreshSession(), appendAsset(), importFile(), openAttachment(), PickedAsset (+7 more)

### Community 9 - "backend/package.json"
Cohesion: 0.07
Nodes (38): dependencies, dotenv@^16.4.7, hono@^4.13.19, @hono/node-server@^2.1.9, jose@^6.2.17, mammoth@^1.12.0, markdown-it@^14.3.0, @neondatabase/serverless@0.10.4 (+30 more)

### Community 10 - "api-types.ts"
Cohesion: 0.06
Nodes (49): AdoptLocalDatabase, AdoptLocalValue, ApiSuccess, BreadcrumbsResponse, CommentDTO, ComputedCellStatus, CreateBlockRequest, CreateCommentRequest (+41 more)

### Community 11 - "frontend/package.json"
Cohesion: 0.13
Nodes (14): expo-haptics@~58.0.8, expo-image-picker@*, @notion-clone/shared@workspace:*, @paralleldrive/cuid2@^3.3.0, react-native-reanimated@*, @notion-clone/shared, main, name (+6 more)

### Community 12 - "engine.ts"
Cohesion: 0.05
Nodes (57): AstNode, Binary, BinaryOp, BoolLit, Call, NullLit, NumberLit, PropRef (+49 more)

### Community 14 - "blocks.service.ts"
Cohesion: 0.26
Nodes (15): createBlock(), deleteBlock(), isDescendant(), listBlocks(), loadBlockInAccessiblePage(), reorderBlock(), resolveAnchors(), updateBlock() (+7 more)

### Community 15 - "routes/databases.ts"
Cohesion: 0.11
Nodes (24): optionalJson(), toDatabaseViewDTO(), CreateDatabaseInput, createDatabaseSchema, CreatePropertyInput, createPropertySchema, CreateRowInput, createRowSchema (+16 more)

### Community 16 - "http/types.ts"
Cohesion: 0.52
Nodes (5): AppBindings, runWithPrisma(), Env, initWorkerEnv(), fetch()

### Community 17 - "prepare-pages.js"
Cohesion: 0.12
Nodes (9): diskBucket(), render(), root, svg(), copies, dist, fs, path (+1 more)

### Community 18 - "compilerOptions"
Cohesion: 0.15
Nodes (12): compilerOptions, allowImportingTsExtensions, baseUrl, moduleResolution, noEmit, paths, strict, types (+4 more)

### Community 20 - "registry/types.ts"
Cohesion: 0.08
Nodes (24): contentPlannerTemplate, crmTemplate, financeTrackerTemplate, habitTrackerTemplate, ALL_PAGE_TEMPLATES, knowledgeBaseTemplate, projectManagementTemplate, readingListTemplate (+16 more)

### Community 21 - "DatabaseView.tsx"
Cohesion: 0.12
Nodes (33): DatabaseView(), VIEWS, FILTER_OPS, FilterSortBar(), addFilter(), addSort(), persist(), filterValueText() (+25 more)

### Community 23 - "shared/package.json"
Cohesion: 0.08
Nodes (27): import, types, import, types, devDependencies, tsx@^4.19.2, @types/node@^22.9.0, typescript@^5.6.3 (+19 more)

### Community 24 - "utils/errors.ts"
Cohesion: 0.20
Nodes (9): consoleLogger(), LogFn, logger, LoggerLike, disconnectPrisma(), app, bindings, server (+1 more)

### Community 25 - "request"
Cohesion: 0.09
Nodes (38): createBlock(), deleteBlock(), reorderBlock(), updateBlock(), request(), addProperty(), addRow(), createDatabase() (+30 more)

### Community 26 - "getAccessiblePage"
Cohesion: 0.12
Nodes (18): ACCESS_RANK, getAccessibleWorkspace(), MAX_TREE_DEPTH, RANK_TO_ACCESS, resolveEffectiveAccess(), roleToAccess(), toPermissionDTO(), createPermission() (+10 more)

### Community 27 - "compilerOptions"
Cohesion: 0.04
Nodes (42): compilerOptions, declaration, lib, module, moduleResolution, noEmitOnError, outDir, rootDir (+34 more)

### Community 28 - "docx.ts"
Cohesion: 0.20
Nodes (9): cheerio@^1.2.0, extFromMime(), extractInline(), htmlToBlocks(), runsFromElement(), parseDocx(), parseHtmlTable(), ExtractedImage (+1 more)

### Community 29 - "register"
Cohesion: 0.31
Nodes (11): loginAndCreatePage(), CSRF_HEADER, DEMO_PASSWORD, makeBlock(), makePage(), makeWorkspace(), register(), uniqueEmail() (+3 more)

### Community 30 - "app.ts"
Cohesion: 0.12
Nodes (37): createApp(), C, created(), errorResponse(), noContent(), ok(), csrfGuard, findUserByIdCached() (+29 more)

### Community 31 - "password.ts"
Cohesion: 0.29
Nodes (12): issueSession(), constantTimeEqual(), fromBase64Url(), toBase64Url(), derive(), encoder, verifyPassword(), digest() (+4 more)

### Community 32 - "zod"
Cohesion: 0.09
Nodes (18): zod@^3.23.8, CreateBlockInput, createBlockSchema, ReorderBlockInput, reorderBlockSchema, UpdateBlockInput, updateBlockSchema, CreateCommentInput (+10 more)

### Community 33 - "session.ts"
Cohesion: 0.21
Nodes (13): AppLayout(), RootLayout(), PageAttachments(), isUnauthorized(), deleteAttachment(), uploadFile(), listAttachments, adoptLocalData() (+5 more)

### Community 34 - "api/auth.ts"
Cohesion: 0.24
Nodes (11): AuthResponse, getMe(), login(), logout(), register(), turnstileHeader(), clearCredentials(), persistNativeTokens() (+3 more)

### Community 35 - "PageDTO"
Cohesion: 0.29
Nodes (6): instantiatePageTemplate(), listPageTemplates(), AdoptLocalPage, PageDTO, PageSummaryDTO, PageTemplateSummaryDTO

### Community 36 - "utils/errors.ts"
Cohesion: 0.15
Nodes (16): toAttachmentDTO(), extOf(), FileBucket, fileHeaders(), isValidStorageKey(), KNOWN_TYPES, mimeForKey(), readUpload() (+8 more)

### Community 38 - "7. PHASE C — DATABASE SYSTEM"
Cohesion: 0.15
Nodes (13): 7. PHASE C — DATABASE SYSTEM, Acceptance criteria for Phase C, C10. Formula Engine, C11. Linked Database Views, C12. Database Templates, C1. Database Architecture, C2. Database Properties, C3. Database Records (+5 more)

### Community 39 - "ui.tsx"
Cohesion: 0.21
Nodes (15): LoginScreen(), RegisterScreen(), HEADING, SharedPage(), ReconnectScreen(), Button(), ErrorBanner(), H1() (+7 more)

### Community 40 - "security/cookies.ts"
Cohesion: 0.26
Nodes (11): C, clearSessionCookies(), setSessionCookies(), ACCESS_COOKIE, ACCESS_TTL_SECONDS, accessCookieOptions(), baseOptions(), clearCookieOptions() (+3 more)

### Community 41 - "Editor.tsx"
Cohesion: 0.10
Nodes (31): BlockRow(), updateImage(), updateLanguage(), BlockRowProps, CTRL_H, dragScroll, LINE, rowRefs (+23 more)

### Community 42 - "devDependencies"
Cohesion: 0.18
Nodes (11): devDependencies, @playwright/test@^1.48.2, @types/node@^22.9.0, @types/react@^19.0.0, typescript@^5.6.3, workbox-build@^7.4.1, @types/node, typescript (+3 more)

### Community 43 - "Notion Clone Root README"
Cohesion: 0.67
Nodes (3): Notion Clone Root README, Spec-Driven Development Pipeline, Verification Gate (lint/typecheck/test:e2e)

### Community 44 - "stores/theme.ts"
Cohesion: 0.26
Nodes (8): TemplatePrefsState, useTemplatePrefs, appStorage, SidebarPrefsState, ThemeMode, ThemeState, UIState, zustand

### Community 45 - "export.service.ts"
Cohesion: 0.36
Nodes (8): blockPlainText(), blockToMarkdown(), richTextToMd(), sanitize(), toMarkdown(), toPdf(), draw(), newPageIfNeeded()

### Community 46 - "pages.service.ts"
Cohesion: 0.18
Nodes (24): assertWorkspaceMember(), importFile(), createBlockTree(), instantiatePageTemplate(), isRelationValue(), listPageTemplates(), resolveBlockContent(), findPageTemplate() (+16 more)

### Community 48 - "openSqliteKV"
Cohesion: 0.28
Nodes (3): getLocalKV(), db(), openSqliteKV()

### Community 49 - "frontend/components/db/CellEditor.tsx"
Cohesion: 0.15
Nodes (37): toPropertyDTO(), toPropertyValueDTO(), toRowDTO(), ViewProps, BoardView(), CellEditor(), nextValue(), save() (+29 more)

### Community 51 - "[pageId].tsx"
Cohesion: 0.15
Nodes (19): PageScreen(), FeaturedStar(), EMOJIS, IconPicker(), pick(), upload(), Tab, isImage() (+11 more)

### Community 52 - "features_plan.md"
Cohesion: 0.18
Nodes (10): 10. PHASE F — UX, PERFORMANCE AND SECURITY, 11. IMPLEMENTATION STRATEGY, 12. TASK MANAGEMENT AND PROGRESS TRACKING, 14. FINAL EXECUTION INSTRUCTIONS, 1. ROLE AND MISSION, 2. GLOBAL CONSTRAINTS, MASTER PROMPT: Implement a docs-Inspired Personal Workspace MVP, Performance requirements (+2 more)

### Community 53 - "local/databases.ts"
Cohesion: 0.05
Nodes (88): isAllowedOrigin(), ApiClientError, createBlock(), deleteBlock(), reorderBlock(), updateBlock(), addProperty(), addRow() (+80 more)

### Community 54 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, android, build:web, dev, e2e:server:backend, e2e:server:frontend, eas-build-post-install, ios (+6 more)

### Community 55 - "adopt.service.ts"
Cohesion: 0.21
Nodes (10): AdoptLocalInput, adoptLocalSchema, isoString, adoptLocalData(), AdoptResult, BLOCK_TYPES, date(), json() (+2 more)

### Community 56 - "4. MULTI-AGENT ORCHESTRATION"
Cohesion: 0.22
Nodes (9): 4. MULTI-AGENT ORCHESTRATION, Agent 1 — Architecture and Data Modeling, Agent 2 — Pages and Navigation, Agent 3 — Block Editor, Agent 4 — Database Engine, Agent 5 — Frontend UX and Design System, Agent 6 — QA and TDD, Agent 7 — Integration and Code Review (+1 more)

### Community 57 - "@playwright/test"
Cohesion: 0.20
Nodes (3): ROOT, HEADERS, @playwright/test

### Community 58 - "routes/auth.ts"
Cohesion: 0.24
Nodes (8): authRoutes, isNative(), sessionBody(), LoginInput, loginSchema, RegisterInput, registerSchema, logout()

### Community 59 - "6. PHASE B — BLOCK-BASED CONTENT EDITOR"
Cohesion: 0.25
Nodes (8): 6. PHASE B — BLOCK-BASED CONTENT EDITOR, Acceptance criteria for Phase B, B1. Core Block Architecture, B3. Text Formatting, B4. Block Manipulation, B5. Editor Experience, B6. Media Handling, B7. Tables of Contents and Layout

### Community 60 - "config/env.ts"
Cohesion: 0.27
Nodes (8): env, Env, envSchema, parsed, AccessTokenPayload, secretKey(), signAccessToken(), verifyAccessToken()

### Community 61 - "C4. Database Views"
Cohesion: 0.29
Nodes (7): Board View, C4. Database Views, Calendar View, Gallery View, List View, Table View, Timeline View

### Community 62 - "expo"
Cohesion: 0.06
Nodes (33): backgroundColor, foregroundImage, adaptiveIcon, edgeToEdge, package, web, projectId, typedRoutes (+25 more)

### Community 64 - "13. DEFINITION OF DONE"
Cohesion: 0.33
Nodes (6): 13. DEFINITION OF DONE, Area A — Pages, Area B — Editor, Area C — Databases, Integration, Quality

### Community 65 - "dependencies"
Cohesion: 0.11
Nodes (19): dependencies, expo-document-picker@*, @expo/metro-runtime@*, expo-router@~58.0.31, expo-sqlite@~58.0.17, lucide-react-native@^1.74.0, nativewind@^4.2.7, react@19.3.0 (+11 more)

### Community 66 - "release-ios.mjs"
Cohesion: 0.11
Nodes (17): app, appJson, appJsonPath, archive, auth, d, exportDir, exported (+9 more)

### Community 67 - "5. PHASE A — PAGES AND CONTENT ORGANIZATION"
Cohesion: 0.33
Nodes (6): 5. PHASE A — PAGES AND CONTENT ORGANIZATION, A1. Page Management, A2. Hierarchical Pages, A3. Navigation, A4. Search, A5. Templates

### Community 68 - "8. PHASE D — CROSS-FEATURE INTEGRATION"
Cohesion: 0.33
Nodes (6): 8. PHASE D — CROSS-FEATURE INTEGRATION, Workflow 1: Personal workspace, Workflow 2: Document creation, Workflow 3: Personal task manager, Workflow 4: Personal knowledge database, Workflow 5: Integrated dashboard

### Community 69 - "Testing layers"
Cohesion: 0.33
Nodes (6): 9. PHASE E — TEST-DRIVEN DEVELOPMENT, End-to-end tests, Integration tests, Regression testing, Testing layers, Unit tests

### Community 70 - "B2. Required Block Types"
Cohesion: 0.33
Nodes (6): B2. Required Block Types, Interactive blocks, Layout blocks, Media blocks, Technical blocks, Text blocks

### Community 73 - "misc.ts"
Cohesion: 0.15
Nodes (8): AttachmentInfo, instantiatePageTemplate(), PAGE_TEMPLATES, isLocalMode(), route(), instantiatePageTemplate, listPageTemplates, SearchResultDTO

### Community 76 - "3. PHASE 0 — REPOSITORY DISCOVERY AND ARCHITECTURAL AUDIT"
Cohesion: 0.50
Nodes (4): 3. PHASE 0 — REPOSITORY DISCOVERY AND ARCHITECTURAL AUDIT, Application architecture, Deliverables, Existing capabilities

### Community 77 - "trash.tsx"
Cohesion: 0.43
Nodes (7): TrashScreen(), destroy(), refresh(), restore(), listTrashedPages, permanentDeletePage, restorePage

### Community 78 - "allowBuilds"
Cohesion: 0.22
Nodes (8): allowBuilds, esbuild, prisma, @prisma/client, @prisma/engines, workerd, nodeLinker, packages

### Community 80 - "Available Actions"
Cohesion: 0.25
Nodes (7): app_check, Available Actions, builds, Installation, iOS, ios beta, ios signing

### Community 85 - "hashPassword"
Cohesion: 0.48
Nodes (5): main(), extractText(), main(), refreshContentText(), hashPassword()

### Community 86 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:worker, dev, postinstall, prisma:deploy, prisma:generate, prisma:migrate (+5 more)

### Community 87 - "auth.service.ts"
Cohesion: 0.20
Nodes (15): getCurrentUser(), IssuedSession, login(), refresh(), RefreshResult, register(), CommentWithUser, toUserDTO() (+7 more)

### Community 89 - "api/helpers.ts"
Cohesion: 0.22
Nodes (9): NOW, API, DEMO_EMAIL, HEADERS, JSON_HEADERS, login(), parseBody(), postJson() (+1 more)

### Community 90 - "pages.schema.ts"
Cohesion: 0.29
Nodes (6): CreatePageInput, createPageSchema, MovePageInput, movePageSchema, UpdatePageInput, updatePageSchema

### Community 91 - "useTurnstile.web.tsx"
Cohesion: 0.53
Nodes (4): getApi(), loadScript(), TurnstileApi, useTurnstile()

### Community 96 - "metro.config.js"
Cohesion: 0.33
Nodes (5): config, { getDefaultConfig }, { withNativeWind }, expo@~58.0.25, expo

## Knowledge Gaps
- **3 isolated node(s):** `expo/tsconfig.base`, `Spec-Driven Development Pipeline`, `Verification Gate (lint/typecheck/test:e2e)`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 519 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@prisma/client` connect `getAccessiblePage` to `databases.service.ts`, `utils/errors.ts`, `markdown.ts`, `backend/package.json`, `export.service.ts`, `blocks.service.ts`, `pages.service.ts`, `http/types.ts`, `frontend/components/db/CellEditor.tsx`, `adopt.service.ts`, `auth.service.ts`, `app.ts`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **What connects `expo/tsconfig.base`, `Spec-Driven Development Pipeline`, `Verification Gate (lint/typecheck/test:e2e)` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PageTree.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12878787878787878 - nodes in this community are weakly interconnected._
- **Why does `@playwright/test` connect `@playwright/test` to `devDependencies`, `frontend/package.json`, `templates.spec.ts`, `sheets.spec.ts`, `api/helpers.ts`, `databases.spec.ts`, `register`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `databases.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1278825995807128 - nodes in this community are weakly interconnected._
- **Why does `LocalStore` connect `LocalStore` to `WorkspaceDTO`, `KV`, `local/databases.ts`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Should `backend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._