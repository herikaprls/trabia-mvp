// Data management classes initialization file
// 
// This file lists all manager classes that should be loaded in order:
// 
// 1. LocalStorageManager - Handles browser storage operations
// 2. AppSettings - Application preferences and configuration
// 3. ProcessManager - Core process CRUD operations
// 4. CacheManager - MCP query caching
// 5. ChatContextManager - Chat history and context management
// 6. PetitionTypeManager - Petition type validation and templates
// 7. OfflineManager - Offline capability and queue management
// 8. TabManager - Tab switching and active process selection
// 9. ResponsiveLayoutManager - Responsive layout handling
// 
// Load order in HTML:
// <script src="js/utils/event-emitter.js"></script>
// <script src="js/managers/LocalStorageManager.js"></script>
// <script src="js/managers/AppSettings.js"></script>
// <script src="js/managers/ProcessManager.js"></script>
// <script src="js/managers/CacheManager.js"></script>
// <script src="js/managers/ChatContextManager.js"></script>
// <script src="js/managers/PetitionTypeManager.js"></script>
// <script src="js/managers/OfflineManager.js"></script>
// <script src="js/managers/TabManager.js"></script>
// <script src="js/managers/ResponsiveLayoutManager.js"></script>
