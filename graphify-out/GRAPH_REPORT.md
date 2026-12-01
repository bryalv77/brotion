# Graph Report - notion-clone  (2026-12-01)

## Corpus Check
- 280 files · ~109,494 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 63 file(s) not represented in the graph (top: (none) 32, .sqlite 8, .sqlite-shm 8)

## Summary
- 1885 nodes · 5052 edges · 102 communities (77 shown, 25 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 42 edges (avg confidence: 0.85)
- Token cost: 0 input · 297,143 output

## Graph Freshness
- Built from commit: `744bdba0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- PageMenu.tsx
- databases.service.ts
- uploads.ts
- backend/package.json
- react-native
- DatabaseView.tsx
- scripts
- markdown.ts
- api/client.ts
- dependencies
- api-types.ts
- frontend/package.json
- engine.ts
- prepare-pages.js
- blocks.service.ts
- routes/databases.ts
- testflight.mjs
- generate-icons.mjs
- compilerOptions
- KV
- registry/types.ts
- zod
- server.ts
- shared/package.json
- workers/index.ts
- request
- api/me.ts
- compilerOptions
- sidebarPrefs.ts
- RichTextInput.web.tsx
- app.ts
- BlockRow
- routes/permissions.ts
- WorkspaceSwitcher.tsx
- Editor.tsx
- templates.spec.ts
- utils/errors.ts
- sheets.spec.ts
- 7. PHASE C — DATABASE SYSTEM
- ui.tsx
- auth/permissions.service.ts
- BlockRow.tsx
- devDependencies
- Notion Clone Root README
- databases.spec.ts
- export.service.ts
- pages.service.ts
- BlockRow.tsx
- openSqliteKV
- frontend/components/db/CellEditor.tsx
- LocalStore
- richText.ts
- features_plan.md
- local/databases.ts
- scripts
- adopt.service.ts
- 4. MULTI-AGENT ORCHESTRATION
- @playwright/test
- session.ts
- 6. PHASE B — BLOCK-BASED CONTENT EDITOR
- BlockDTO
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
- local/seed.ts
- markdown.ts
- 3. PHASE 0 — REPOSITORY DISCOVERY AND ARCHITECTURAL AUDIT
- useTurnstile.web.tsx
- allowBuilds
- expo-audio
- Available Actions
- react-native-svg@15.16.0
- react-native-reanimated@*
- secureStore.web.ts
- react-native-worklets@0.13.0
- scripts
- auth.service.ts
- AGENTS.md
- api/helpers.ts
- expo-constants@*
- expo-linking
- @expo/metro-runtime@*
- expo-status-bar
- expo-secure-store
- react-native-gesture-handler@~3.3.0
- metro.config.js
- react-native-screens@*

## God Nodes (most connected - your core abstractions)
1. `getPrisma()` - 104 edges
2. `request()` - 58 edges
3. `getAccessiblePage()` - 57 edges
4. `getLocalStore()` - 52 edges
5. `react-native` - 45 edges
6. `notFound()` - 41 edges
7. `BlockRow()` - 38 edges
8. `LocalStore` - 34 edges
9. `badRequest()` - 31 edges
10. `react` - 31 edges

## Surprising Connections (you probably didn't know these)
- `SessionState` --references--> `UserDTO`  [EXTRACTED]
  frontend/lib/session.ts → shared/api-types.ts
- `TplBlockNode` --references--> `RichText`  [EXTRACTED]
  backend/src/modules/page-templates/registry/types.ts → shared/api-types.ts
- `TplPropertyDefinition` --references--> `PropertyType`  [EXTRACTED]
  backend/src/modules/page-templates/registry/types.ts → shared/api-types.ts
- `AssembledRow` --references--> `ComputedCell`  [EXTRACTED]
  frontend/lib/data/local/databases.ts → shared/api-types.ts
- `TplViewDefinition` --references--> `ViewType`  [EXTRACTED]
  backend/src/modules/page-templates/registry/types.ts → shared/api-types.ts

## Import Cycles
- 2-file cycle: `shared/applyViewConfig.ts -> shared/index.ts -> shared/applyViewConfig.ts`

## Communities (102 total, 25 thin omitted)

### Community 0 - "PageMenu.tsx"
Cohesion: 0.09
Nodes (34): AudioPlayerCard(), ensurePlayerLoaded(), togglePlay(), formatTime(), FeaturedStar(), PageAttachments(), MenuItem(), PageMenu() (+26 more)

### Community 1 - "databases.service.ts"
Cohesion: 0.13
Nodes (44): getAccessiblePage(), toCommentDTO(), createComment(), deleteComment(), listComments(), loadCommentInAccessiblePage(), updateComment(), toDatabaseDTO() (+36 more)

### Community 2 - "uploads.ts"
Cohesion: 0.15
Nodes (14): AudioPlayerCardProps, AttachmentInfo, listAttachments(), appendAsset(), importFile(), openAttachment(), PickedAsset, sessionFlag (+6 more)

### Community 3 - "backend/package.json"
Cohesion: 0.10
Nodes (26): devDependencies, @cloudflare/workers-types@^5.20261116.1, pino-pretty@^11.3.0, prisma@^5.22.0, tsx@^4.19.2, @types/markdown-it@^14.1.2, @types/node@^22.9.0, @types/pg@8.11.6 (+18 more)

### Community 4 - "react-native"
Cohesion: 0.12
Nodes (32): RootLayout(), AppShell(), FILTER_OPS, FeaturedPages(), plainSnippet(), QuickSearch(), close(), select() (+24 more)

### Community 5 - "DatabaseView.tsx"
Cohesion: 0.12
Nodes (30): DatabaseView(), VIEWS, FilterSortBar(), addFilter(), addSort(), persist(), filterValueText(), TemplatesModal() (+22 more)

### Community 6 - "scripts"
Cohesion: 0.06
Nodes (38): devDependencies, concurrently@^8.2.2, eslint@^8.57.1, eslint-config-prettier@^9.1.0, prettier@^3.3.3, typescript@^5.6.3, @typescript-eslint/eslint-plugin@^7.18.0, @typescript-eslint/parser@^7.18.0 (+30 more)

### Community 7 - "markdown.ts"
Cohesion: 0.16
Nodes (14): parseByFormat(), SUPPORTED_EXTENSIONS, extFromMime(), extractInline(), htmlToBlocks(), runsFromElement(), parseDocx(), parseHtmlTable() (+6 more)

### Community 8 - "api/client.ts"
Cohesion: 0.10
Nodes (21): AuthResponse, getMe(), login(), logout(), register(), turnstileHeader(), clearCredentials(), HOST (+13 more)

### Community 9 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, cheerio@^1.2.0, hono@^4.13.19, mammoth@^1.12.0, @notion-clone/shared@workspace:*, @prisma/adapter-neon@5.22.0, @prisma/client@^5.22.0, unpdf@^1.8.0 (+7 more)

### Community 10 - "api-types.ts"
Cohesion: 0.06
Nodes (49): AdoptLocalDatabase, AdoptLocalValue, ApiSuccess, BreadcrumbsResponse, ComputedCellStatus, CreateBlockRequest, CreateCommentRequest, CreatePermissionRequest (+41 more)

### Community 11 - "frontend/package.json"
Cohesion: 0.12
Nodes (16): expo-document-picker@*, expo-file-system@*, expo-image-picker@*, expo-sqlite@~58.0.17, react-dom@19.3.0, tailwindcss@^3.4.17, main, name (+8 more)

### Community 12 - "engine.ts"
Cohesion: 0.05
Nodes (57): AstNode, Binary, BinaryOp, BoolLit, Call, NullLit, NumberLit, PropRef (+49 more)

### Community 13 - "prepare-pages.js"
Cohesion: 0.22
Nodes (8): workbox-build@^7.4.1, copies, dist, fs, generateServiceWorker(), path, scriptsDir, workbox-build

### Community 14 - "blocks.service.ts"
Cohesion: 0.16
Nodes (20): ACCESS_RANK, MAX_TREE_DEPTH, RANK_TO_ACCESS, resolveEffectiveAccess(), roleToAccess(), createBlock(), deleteBlock(), isDescendant() (+12 more)

### Community 15 - "routes/databases.ts"
Cohesion: 0.08
Nodes (32): optionalJson(), databasesRoutes, pageDatabasesRoutes, rowsRoutes, toDatabaseViewDTO(), toPropertyDTO(), toPropertyValueDTO(), toRowDTO() (+24 more)

### Community 16 - "testflight.mjs"
Cohesion: 0.10
Nodes (19): appJson, appJsonPath, appName, args, buildDir, buildNumber, explicitVersion, fail() (+11 more)

### Community 17 - "generate-icons.mjs"
Cohesion: 0.18
Nodes (4): diskBucket(), render(), root, svg()

### Community 18 - "compilerOptions"
Cohesion: 0.15
Nodes (12): compilerOptions, allowImportingTsExtensions, baseUrl, moduleResolution, noEmit, paths, strict, types (+4 more)

### Community 20 - "registry/types.ts"
Cohesion: 0.08
Nodes (24): contentPlannerTemplate, crmTemplate, financeTrackerTemplate, habitTrackerTemplate, ALL_PAGE_TEMPLATES, knowledgeBaseTemplate, projectManagementTemplate, readingListTemplate (+16 more)

### Community 21 - "zod"
Cohesion: 0.09
Nodes (18): zod@^3.23.8, CreateBlockInput, createBlockSchema, ReorderBlockInput, reorderBlockSchema, UpdateBlockInput, updateBlockSchema, CreateCommentInput (+10 more)

### Community 22 - "server.ts"
Cohesion: 0.12
Nodes (15): dotenv@^16.4.7, @hono/node-server@^2.1.9, pino@^9.5.0, consoleLogger(), LogFn, logger, LoggerLike, disconnectPrisma() (+7 more)

### Community 23 - "shared/package.json"
Cohesion: 0.08
Nodes (27): import, types, import, types, devDependencies, tsx@^4.19.2, @types/node@^22.9.0, typescript@^5.6.3 (+19 more)

### Community 24 - "workers/index.ts"
Cohesion: 0.22
Nodes (11): @neondatabase/serverless@0.10.4, pg@^8.23.1, @prisma/adapter-pg@5.22.0, AppBindings, runWithPrisma(), Env, initWorkerEnv(), fetch() (+3 more)

### Community 25 - "request"
Cohesion: 0.10
Nodes (35): createBlock(), deleteBlock(), reorderBlock(), updateBlock(), request(), addProperty(), addRow(), createDatabase() (+27 more)

### Community 26 - "api/me.ts"
Cohesion: 0.50
Nodes (3): adoptLocal(), AdoptLocalRequest, AdoptLocalResponse

### Community 27 - "compilerOptions"
Cohesion: 0.04
Nodes (42): compilerOptions, declaration, lib, module, moduleResolution, noEmitOnError, outDir, rootDir (+34 more)

### Community 28 - "sidebarPrefs.ts"
Cohesion: 0.24
Nodes (8): TemplatePrefsState, useTemplatePrefs, secureStore, appStorage, PageSort, SidebarPrefsState, UIState, zustand

### Community 29 - "RichTextInput.web.tsx"
Cohesion: 0.14
Nodes (25): HEADING, renderRuns(), applyTextDiff(), HEADING_MARKS, HEADING_STYLES, plainTextOf(), runText(), NativeTextInput (+17 more)

### Community 30 - "app.ts"
Cohesion: 0.14
Nodes (33): createApp(), C, created(), errorResponse(), noContent(), ok(), csrfGuard, findUserByIdCached() (+25 more)

### Community 31 - "BlockRow"
Cohesion: 0.17
Nodes (18): BlockRow(), activateDrag(), commitItems(), findDropTarget(), handleItemEnter(), handleItemRemove(), handleItemRunsChange(), handleItemToggle() (+10 more)

### Community 32 - "routes/permissions.ts"
Cohesion: 0.36
Nodes (5): toPermissionDTO(), createPermission(), deletePermission(), getPageByShareToken(), listPermissions()

### Community 33 - "WorkspaceSwitcher.tsx"
Cohesion: 0.09
Nodes (29): WorkspaceIndex(), WorkspaceView(), TrashScreen(), destroy(), refresh(), restore(), ScrollScreen(), workspaceIdFromPath() (+21 more)

### Community 34 - "Editor.tsx"
Cohesion: 0.19
Nodes (15): isTextType(), blockToText(), BlinkingCursor(), Editor, EditorHandle, optimisticBlock(), PendingUpdate, tempId() (+7 more)

### Community 36 - "utils/errors.ts"
Cohesion: 0.14
Nodes (17): toAttachmentDTO(), deleteAttachment(), extOf(), FileBucket, fileHeaders(), isValidStorageKey(), KNOWN_TYPES, mimeForKey() (+9 more)

### Community 38 - "7. PHASE C — DATABASE SYSTEM"
Cohesion: 0.15
Nodes (13): 7. PHASE C — DATABASE SYSTEM, Acceptance criteria for Phase C, C10. Formula Engine, C11. Linked Database Views, C12. Database Templates, C1. Database Architecture, C2. Database Properties, C3. Database Records (+5 more)

### Community 39 - "ui.tsx"
Cohesion: 0.16
Nodes (22): PageScreen(), LoginScreen(), RegisterScreen(), SharedPage(), EMOJIS, IconPicker(), pick(), upload() (+14 more)

### Community 40 - "auth/permissions.service.ts"
Cohesion: 0.52
Nodes (5): getAccessibleWorkspace(), toWorkspaceDTO(), createWorkspace(), getWorkspace(), listWorkspacesForUser()

### Community 41 - "BlockRow.tsx"
Cohesion: 0.24
Nodes (11): initialItemsFor(), blockToRuns(), coerceRichText(), EditableRowItem, getListItems(), getTodoItems(), isRecord(), makeBlock() (+3 more)

### Community 42 - "devDependencies"
Cohesion: 0.25
Nodes (8): devDependencies, @playwright/test@^1.48.2, @types/node@^22.9.0, @types/react@^19.0.0, typescript@^5.6.3, @types/node, typescript, @types/react

### Community 43 - "Notion Clone Root README"
Cohesion: 0.67
Nodes (3): Notion Clone Root README, Spec-Driven Development Pipeline, Verification Gate (lint/typecheck/test:e2e)

### Community 45 - "export.service.ts"
Cohesion: 0.27
Nodes (10): pdf-lib@^1.17.1, blockPlainText(), blockToMarkdown(), richTextToMd(), sanitize(), toMarkdown(), toPdf(), draw() (+2 more)

### Community 46 - "pages.service.ts"
Cohesion: 0.10
Nodes (36): pagesRoutes, workspacePagesRoutes, workspaceTrashRoutes, assertWorkspaceMember(), importFile(), createBlockTree(), instantiatePageTemplate(), isRelationValue() (+28 more)

### Community 47 - "BlockRow.tsx"
Cohesion: 0.15
Nodes (14): BLOCK_METRICS, BlockFormatBar, BlockRowProps, DEFAULT_METRICS, dragScroll, rowDropSetters, rowRefs, TextInputHandle (+6 more)

### Community 48 - "openSqliteKV"
Cohesion: 0.28
Nodes (3): getLocalKV(), db(), openSqliteKV()

### Community 49 - "frontend/components/db/CellEditor.tsx"
Cohesion: 0.17
Nodes (37): ViewProps, BoardView(), CellEditor(), nextValue(), save(), CellEditorProps, GalleryView(), colorFor() (+29 more)

### Community 51 - "richText.ts"
Cohesion: 0.37
Nodes (12): activeMarksInRange(), cleanMarks(), isHeadingMark(), joinRunsWithNewline(), marksAt(), marksKey(), normalizeRuns(), replaceRangeWithText() (+4 more)

### Community 52 - "features_plan.md"
Cohesion: 0.18
Nodes (10): 10. PHASE F — UX, PERFORMANCE AND SECURITY, 11. IMPLEMENTATION STRATEGY, 12. TASK MANAGEMENT AND PROGRESS TRACKING, 14. FINAL EXECUTION INSTRUCTIONS, 1. ROLE AND MISSION, 2. GLOBAL CONSTRAINTS, MASTER PROMPT: Implement a docs-Inspired Personal Workspace MVP, Performance requirements (+2 more)

### Community 53 - "local/databases.ts"
Cohesion: 0.06
Nodes (81): ApiClientError, createBlock(), deleteBlock(), reorderBlock(), updateBlock(), addProperty(), addRow(), AssembledRow (+73 more)

### Community 54 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, android, build:web, dev, e2e:server:backend, e2e:server:frontend, eas-build-post-install, ios (+7 more)

### Community 55 - "adopt.service.ts"
Cohesion: 0.21
Nodes (10): AdoptLocalInput, adoptLocalSchema, isoString, adoptLocalData(), AdoptResult, BLOCK_TYPES, date(), json() (+2 more)

### Community 56 - "4. MULTI-AGENT ORCHESTRATION"
Cohesion: 0.22
Nodes (9): 4. MULTI-AGENT ORCHESTRATION, Agent 1 — Architecture and Data Modeling, Agent 2 — Pages and Navigation, Agent 3 — Block Editor, Agent 4 — Database Engine, Agent 5 — Frontend UX and Design System, Agent 6 — QA and TDD, Agent 7 — Integration and Code Review (+1 more)

### Community 57 - "@playwright/test"
Cohesion: 0.20
Nodes (3): ROOT, HEADERS, @playwright/test

### Community 58 - "session.ts"
Cohesion: 0.32
Nodes (9): AppLayout(), isUnauthorized(), adoptLocalData(), queryClient, enterGuest(), finishSignIn(), SessionMode, SessionState (+1 more)

### Community 59 - "6. PHASE B — BLOCK-BASED CONTENT EDITOR"
Cohesion: 0.25
Nodes (8): 6. PHASE B — BLOCK-BASED CONTENT EDITOR, Acceptance criteria for Phase B, B1. Core Block Architecture, B3. Text Formatting, B4. Block Manipulation, B5. Editor Experience, B6. Media Handling, B7. Tables of Contents and Layout

### Community 60 - "BlockDTO"
Cohesion: 0.20
Nodes (3): LocalSnapshot, BlockDTO, WorkspaceDTO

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
Cohesion: 0.10
Nodes (20): dependencies, expo-haptics@~58.0.8, expo-router@~58.0.31, expo-sharing@*, idb@^8.0.4, lucide-react-native@^1.74.0, @notion-clone/shared@workspace:*, @paralleldrive/cuid2@^3.3.0 (+12 more)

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

### Community 72 - "openIdbKV"
Cohesion: 0.31
Nodes (3): db(), openIdbKV(), getLocalKV()

### Community 73 - "misc.ts"
Cohesion: 0.15
Nodes (9): instantiatePageTemplate(), listPageTemplates(), instantiatePageTemplate(), PAGE_TEMPLATES, isLocalMode(), route(), instantiatePageTemplate, listPageTemplates (+1 more)

### Community 74 - "local/seed.ts"
Cohesion: 0.47
Nodes (4): handleMainRunsChange(), block(), ensureLocalSeeded(), text()

### Community 75 - "markdown.ts"
Cohesion: 0.36
Nodes (7): markdown-it@^14.3.0, findInline(), inlineTokenToRichText(), md, parseMarkdown(), parseTableTokens(), markdown-it

### Community 76 - "3. PHASE 0 — REPOSITORY DISCOVERY AND ARCHITECTURAL AUDIT"
Cohesion: 0.50
Nodes (4): 3. PHASE 0 — REPOSITORY DISCOVERY AND ARCHITECTURAL AUDIT, Application architecture, Deliverables, Existing capabilities

### Community 77 - "useTurnstile.web.tsx"
Cohesion: 0.53
Nodes (4): getApi(), loadScript(), TurnstileApi, useTurnstile()

### Community 78 - "allowBuilds"
Cohesion: 0.22
Nodes (8): allowBuilds, esbuild, prisma, @prisma/client, @prisma/engines, workerd, nodeLinker, packages

### Community 80 - "Available Actions"
Cohesion: 0.25
Nodes (7): app_check, Available Actions, builds, Installation, iOS, ios beta, ios signing

### Community 86 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:worker, dev, postinstall, prisma:deploy, prisma:generate, prisma:migrate (+5 more)

### Community 87 - "auth.service.ts"
Cohesion: 0.06
Nodes (60): jose@^6.2.17, main(), extractText(), main(), refreshContentText(), env, Env, envSchema (+52 more)

### Community 89 - "api/helpers.ts"
Cohesion: 0.19
Nodes (20): NOW, loginAndCreatePage(), API, CSRF_HEADER, DEMO_EMAIL, DEMO_PASSWORD, HEADERS, JSON_HEADERS (+12 more)

### Community 96 - "metro.config.js"
Cohesion: 0.25
Nodes (7): config, { getDefaultConfig }, { withNativeWind }, expo@~58.0.25, nativewind@^4.2.7, expo, nativewind

## Knowledge Gaps
- **3 isolated node(s):** `expo/tsconfig.base`, `Spec-Driven Development Pipeline`, `Verification Gate (lint/typecheck/test:e2e)`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 553 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **25 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@prisma/client` connect `pages.service.ts` to `routes/permissions.ts`, `databases.service.ts`, `backend/package.json`, `utils/errors.ts`, `markdown.ts`, `auth/permissions.service.ts`, `dependencies`, `export.service.ts`, `blocks.service.ts`, `routes/databases.ts`, `adopt.service.ts`, `auth.service.ts`, `workers/index.ts`, `app.ts`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **What connects `expo/tsconfig.base`, `Spec-Driven Development Pipeline`, `Verification Gate (lint/typecheck/test:e2e)` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PageMenu.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08776595744680851 - nodes in this community are weakly interconnected._
- **Why does `@playwright/test` connect `@playwright/test` to `templates.spec.ts`, `sheets.spec.ts`, `devDependencies`, `frontend/package.json`, `databases.spec.ts`, `api/helpers.ts`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `databases.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13062409288824384 - nodes in this community are weakly interconnected._
- **Why does `react-native` connect `react-native` to `PageMenu.tsx`, `WorkspaceSwitcher.tsx`, `Editor.tsx`, `uploads.ts`, `dependencies`, `DatabaseView.tsx`, `ui.tsx`, `api/client.ts`, `frontend/package.json`, `BlockRow.tsx`, `frontend/components/db/CellEditor.tsx`, `RichTextInput.web.tsx`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `backend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09971509971509972 - nodes in this community are weakly interconnected._