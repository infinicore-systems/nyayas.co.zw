// What a reviewer has marked, and the message that carries it back. No browser APIs here.
//
// marks: { name, area, groups: { [groupId]: { print, done, flags: { [itemIndex]: comment } } } }
// An item with a flag needs attention; an empty comment means the reviewer is not sure.
// Every other item in a finished group was marked right.

// Changes whenever the wording does, so an answer is never carried over to new wording.
export function fingerprint(value) {
  let hash = 0x811c9dc5;
  for (const char of JSON.stringify(value)) {
    hash = Math.imul(hash ^ char.codePointAt(0), 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

export function emptyMarks() {
  return { name: '', area: '', groups: {} };
}

// Reads saved marks, dropping any group whose wording has changed since.
export function readMarks(round, text) {
  const marks = emptyMarks();
  let saved;
  try {
    saved = JSON.parse(text);
  } catch {
    return marks;
  }
  if (!saved || typeof saved !== 'object') return marks;
  if (typeof saved.name === 'string') marks.name = saved.name;
  if (typeof saved.area === 'string') marks.area = saved.area;
  for (const group of round.groups) {
    const old = saved.groups?.[group.id];
    if (old?.print !== fingerprint(group.items)) continue;
    const mine = groupMarks(marks, group);
    mine.done = old.done === true;
    for (const [index, comment] of Object.entries(old.flags ?? {})) {
      if (group.items[index] && typeof comment === 'string') mine.flags[index] = comment;
    }
  }
  return marks;
}

export function groupMarks(marks, group) {
  return (marks.groups[group.id] ??= { print: fingerprint(group.items), done: false, flags: {} });
}

export function tally(round, marks) {
  const total = { items: 0, right: 0, change: 0, unsure: 0, unchecked: 0 };
  for (const group of round.groups) {
    const { done, flags } = groupMarks(marks, group);
    const comments = Object.values(flags);
    const change = comments.filter((comment) => comment.trim()).length;
    const rest = group.items.length - comments.length;
    total.items += group.items.length;
    total.change += change;
    total.unsure += comments.length - change;
    total[done ? 'right' : 'unchecked'] += rest;
  }
  return total;
}

export function nextGroup(round, marks, afterId) {
  const start = round.groups.findIndex((group) => group.id === afterId) + 1;
  const order = [...round.groups.slice(start), ...round.groups.slice(0, start)];
  return order.find((group) => !groupMarks(marks, group).done) ?? null;
}

// One set of groups for the whole page. Group ids must be unique across rounds.
export function allGroups(rounds) {
  return { groups: rounds.flatMap((round) => round.groups) };
}

function roundLines(round, marks) {
  const total = tally(round, marks);
  const lines = [round.title.toUpperCase(), `Right: ${total.right} of ${total.items}`];
  const section = (heading, wanted) => {
    const found = [];
    let count = 0;
    for (const group of round.groups) {
      for (const [index, comment] of Object.entries(groupMarks(marks, group).flags)) {
        if (Boolean(comment.trim()) !== wanted) continue;
        const item = group.items[index];
        count += 1;
        found.push(`${count}. ${item.shona ?? item.note} (${group.title} ${Number(index) + 1})`);
        if (wanted) found.push(`   ${comment.trim().replace(/\s+/g, ' ')}`);
      }
    }
    if (found.length) lines.push(heading, ...found);
  };
  section('Needs a change:', true);
  section('Not sure:', false);
  const open = round.groups.filter((group) => !groupMarks(marks, group).done);
  if (open.length === round.groups.length) lines.push('Not checked yet: all groups');
  else if (open.length) lines.push(`Not checked yet: ${open.map((group) => group.title).join(', ')}`);
  lines.push(`Ref: ${round.id}-${fingerprint(round.groups)}`);
  return lines;
}

export function buildMessage(rounds, marks) {
  const lines = ['Nyayas Shona review'];
  if (marks.name.trim()) lines.push(`Reviewed by: ${marks.name.trim()}`);
  if (marks.area.trim()) lines.push(`Dialect or home area: ${marks.area.trim()}`);
  for (const round of rounds) lines.push('', ...roundLines(round, marks));
  return lines.join('\n');
}
