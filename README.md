# Google Drive Incremental Migration Tool

This script performs a recursive copy of a source folder (shared with you) into a target folder in your own Google Drive. It is specifically designed to bypass Google's 6-minute execution limit by saving its state and resuming automatically.

## 📁 How to find Folder IDs
1. Open the folder in your web browser.
2. Look at the URL in the address bar.
3. The ID is the long string of letters and numbers after `folders/`.
   * *Example:* `https://drive.google.com/drive/folders/1abc123_XYZ-789`
   * **The ID is:** `1abc123_XYZ-789`

---

## 🚀 Setup Instructions
1. Go to [script.google.com](https://script.google.com).
2. Create a **New Project**.
3. Rename the default file `code.gs` to `migration.gs`.
4. Paste the script code into `migration.gs`.
5. Update the `SOURCE_URL_OR_ID` and `TARGET_URL_OR_ID` variables at the top of the script with your specific IDs.
6. Click **Save** (disk icon).

---

## ⏰ Automating the Job (Every 10 Minutes)
Google Apps Script has a maximum execution time of 6 minutes per run. This script stops itself at 4.5 minutes to save progress. To finish a large migration, set a timer:

1. In the Apps Script editor, click the **Triggers** icon (the clock 🕒 on the left sidebar).
2. Click **+ Add Trigger** (bottom right).
3. Configure the following:
   * **Function to run:** `startResumeCopy`
   * **Event source:** `Time-driven`
   * **Type of time based trigger:** `Minutes timer`
   * **Minute interval:** `Every 10 minutes`
4. Click **Save** and authorize the script when prompted.

---

## 📈 How to Check Advancement
* **Execution Logs:** Click the **Executions** icon (list icon on the left) to see which files are currently being copied.
* **Progress File:** A file named `migration_state.json` will be created in your Drive root. It contains the list of folders remaining in the `queue`.
* **Completion:** Once the log shows `✅✅✅ MIGRATION COMPLETED SUCCESSFULLY!`, you can delete the trigger and the JSON file.

---

## 🛠 Troubleshooting & Reset
* **Starting Over:** If you want to restart the migration from zero, run the `RESET_ALL` function within the script editor. This will delete the memory file.
* **Errors:** If a folder is restricted or inaccessible, the script will log the error, skip that folder, and continue with the next one to prevent the entire job from getting stuck.