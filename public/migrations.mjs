// Moves a saved progress file forward when the curriculum version changes.
//
// Adding or correcting accepted answers does not need a new version: recorded
// results are kept as they were. Change CURRICULUM only when a saved file needs
// rewriting, such as when an exercise is removed or renamed, or the assessment
// changes, or when exercises are added, so that an older page says it does not
// recognise the file. Then add one step here from the previous version. Never edit
// or remove a released step.
//
// Each step is {from, to, migrate}. migrate receives the parsed, not yet
// validated file and returns a new one. The importer validates the result.
export const MIGRATIONS=[
  // Exercises were added; nothing in a saved file changes.
  {from:'2026.12.1',to:'2026.12.2',migrate:file=>file},
];

export function migrateProgress(raw,current,steps=MIGRATIONS){
  let file=raw;
  const seen=new Set();
  while(file.curriculumVersion!==current){
    const step=steps.find(s=>s.from===file.curriculumVersion);
    if(!step||seen.has(step))throw Error('This file was made with a version of the lessons that this page does not recognise. Reload the page and try again, and keep your original file.');
    seen.add(step);
    file={...step.migrate(file),curriculumVersion:step.to};
  }
  return file;
}
