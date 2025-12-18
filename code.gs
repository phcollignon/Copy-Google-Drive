/**
 * INCREMENTAL DRIVE MIGRATION SCRIPT
 * Features: Recursive copy, timeout protection, and progress memory.
 */

// --- CONFIGURATION ---
// Paste your Folder IDs or full URLs here
var SOURCE_URL_OR_ID = "PASTE_SOURCE_ID_HERE"; 
var TARGET_URL_OR_ID = "PASTE_TARGET_ID_HERE";

// Script will stop safely at 4.5 minutes to avoid being killed by Google (6min limit)
var TIME_LIMIT_MINUTES = 4.5; 
var STATE_FILENAME = "migration_state.json";

/**
 * Main function to start or resume the copy process.
 */
function startResumeCopy() {
  var startTime = new Date().getTime();
  
  // 1. Load progress from the JSON file
  var state = loadState();
  
  if (!state) {
    // INITIAL SETUP (First run)
    var sourceId = extractId(SOURCE_URL_OR_ID);
    var targetId = extractId(TARGET_URL_OR_ID);
    
    if (!sourceId) { 
      Logger.log("❌ Error: Source ID not found"); 
      return; 
    }
    
    // If no target ID provided, create a new folder in Root
    if (!targetId || targetId === "PASTE_TARGET_ID_HERE") {
       var sourceName = DriveApp.getFolderById(sourceId).getName();
       targetId = DriveApp.createFolder(sourceName + "_MIGRATION_COPY").getId();
    }

    state = {
      queue: [sourceId],      // List of folder IDs to process
      mapping: {},           // Memory: Source_ID => Target_ID
      processedFilesCount: 0
    };
    state.mapping[sourceId] = targetId;
    Logger.log("🏁 INITIAL START: " + sourceId + " -> " + targetId);
    saveState(state);
  } else {
    Logger.log("🔄 RESUMING WORK... (Folders remaining in queue: " + state.queue.length + ")");
  }

  // 2. Processing Loop
  while (state.queue.length > 0) {
    
    // Timeout Protection
    if (isTimeUp(startTime)) {
      Logger.log("⏳ Time is up! Saving state. The next trigger will resume automatically.");
      break;
    }

    // Get the first folder in the queue
    var currentSourceId = state.queue[0]; 
    var currentTargetId = state.mapping[currentSourceId];
    
    try {
      var srcFolder = DriveApp.getFolderById(currentSourceId);
      var tgtFolder = DriveApp.getFolderById(currentTargetId);
      
      Logger.log("📂 Processing Folder: " + srcFolder.getName());

      // A. COPY FILES
      var files = srcFolder.getFiles();
      var existingMap = getExistingFileNames(tgtFolder);
      
      while (files.hasNext()) {
        if (isTimeUp(startTime)) { 
          Logger.log("⏳ Pausing during file copy..."); 
          break; 
        }
        
        var file = files.next();
        // Skip if file already exists in target (by name)
        if (!existingMap[file.getName()]) {
          try {
            file.makeCopy(file.getName(), tgtFolder);
            state.processedFilesCount++;
            if(state.processedFilesCount % 10 === 0) {
              Logger.log("... " + state.processedFilesCount + " files copied so far");
            }
          } catch(e) {
            Logger.log("⚠️ Error copying file " + file.getName() + ": " + e);
          }
        }
      }
      
      if (isTimeUp(startTime)) break;

      // B. MANAGE SUB-FOLDERS (Recursion)
      var subFolders = srcFolder.getFolders();
      while (subFolders.hasNext()) {
        var subSrc = subFolders.next();
        var subName = subSrc.getName();
        
        var subTgtId = null;
        var existingSubs = tgtFolder.getFoldersByName(subName);
        
        // Check if subfolder already exists
        if (existingSubs.hasNext()) {
          subTgtId = existingSubs.next().getId();
        } else {
          subTgtId = tgtFolder.createFolder(subName).getId();
          Logger.log("➕ Created Folder: " + subName);
        }
        
        // Add subfolder to queue if not already mapped
        if (!state.mapping[subSrc.getId()]) {
          state.mapping[subSrc.getId()] = subTgtId;
          state.queue.push(subSrc.getId());
        }
      }

      // C. FOLDER FINISHED: Remove from queue
      state.queue.shift(); 
      saveState(state);
      
    } catch (e) {
      Logger.log("❌ Error accessing folder " + currentSourceId + " (Skipped): " + e);
      state.queue.shift(); 
      saveState(state);
    }
  }
  
  if (state.queue.length === 0) {
    Logger.log("✅✅✅ MIGRATION COMPLETED SUCCESSFULLY! ✅✅✅");
    Logger.log("You can now delete the 'migration_state.json' file.");
  } else {
    saveState(state);
  }
}

// --- UTILITIES ---

function isTimeUp(startTime) {
  var now = new Date().getTime();
  return (now - startTime) > (TIME_LIMIT_MINUTES * 60 * 1000);
}

function getExistingFileNames(folder) {
  var map = {};
  var files = folder.getFiles();
  while (files.hasNext()) { map[files.next().getName()] = true; }
  return map;
}

function extractId(url) {
  if (!url) return "";
  var match = url.match(/[-\w]{25,}/);
  return match ? match[0] : url;
}

function saveState(state) {
  var files = DriveApp.getFilesByName(STATE_FILENAME);
  if (files.hasNext()) {
    files.next().setContent(JSON.stringify(state));
  } else {
    DriveApp.createFile(STATE_FILENAME, JSON.stringify(state));
  }
}

function loadState() {
  var files = DriveApp.getFilesByName(STATE_FILENAME);
  if (files.hasNext()) {
    var content = files.next().getBlob().getDataAsString();
    return JSON.parse(content);
  }
  return null;
}

/**
 * Run this function to wipe the memory and start over from scratch.
 */
function RESET_ALL() {
  var files = DriveApp.getFilesByName(STATE_FILENAME);
  while (files.hasNext()) { files.next().setTrashed(true); }
  Logger.log("Memory cleared. You can restart from scratch.");
}