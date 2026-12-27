/* Data transformations shared by the desktop controls and the browser tests. */
const BentoDesk = (() => {
  "use strict";

  // URL path, query and fragment can distinguish different documents. Only
  // canonicalize the parts which the browser itself treats as equivalent.
  function urlKey(url) {
    try {
      const parsed = new URL(url);
      return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
    } catch { return ""; }
  }

  function uniqueLinks(urls) {
    return [...new Set(urls.map(urlKey).filter(Boolean))];
  }

  // Older backups stored a lowercased URL minus trailing slashes. Resolve
  // those keys against the actual bookmarks before changing their format.
  function migrateFrequent(state) {
    if (!state.freqOrder.length && !state.freqHidden.length) return;
    const legacy = url => url.replace(/\/+$/, "").toLowerCase();
    const lookup = new Map();
    for (const cat of state.categories) {
      for (const { url } of cat.items) {
        const key = legacy(url);
        if (!lookup.has(key)) lookup.set(key, []);
        lookup.get(key).push(url);
      }
    }
    for (const field of ["freqOrder", "freqHidden"]) {
      state[field] = uniqueLinks(state[field].flatMap(key => lookup.get(legacy(key)) || [key]));
    }
  }

  function spacesFrom(raw) {
    if (!Array.isArray(raw)) return [];
    const ids = new Set();
    const result = [];
    for (const row of raw) {
      if (!row || typeof row.id !== "string" || !/^[\w.-]+$/.test(row.id) || ids.has(row.id)) continue;
      if (typeof row.name !== "string" || !row.name.trim() || !Array.isArray(row.links)) continue;
      ids.add(row.id);
      result.push({ id: row.id, name: row.name.trim().slice(0, 32), links: uniqueLinks(row.links) });
    }
    return result;
  }

  function siteKey(cat, site) {
    return JSON.stringify([cat.id, site.id]);
  }

  function groupByLink(entries) {
    const groups = new Map();
    for (const entry of entries) {
      const key = urlKey(entry.site.url);
      if (!key) continue;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(entry);
    }
    return groups;
  }

  // Keep the pinned copy if there is one, otherwise keep the first copy.
  function duplicateInfo(entries) {
    const extras = new Set(), all = new Set();
    for (const group of groupByLink(entries).values()) {
      if (group.length < 2) continue;
      const keep = group.find(e => e.site.pinned) || group[0];
      for (const e of group) {
        const key = siteKey(e.cat, e.site);
        all.add(key);
        if (e !== keep) extras.add(key);
      }
    }
    return { all, extras };
  }

  function moveVisible(widgets, from, to) {
    const visible = widgets.filter(w => w.visible);
    if (!visible[from] || !visible[to] || from === to) return widgets;
    const [moved] = visible.splice(from, 1);
    visible.splice(to, 0, moved);
    // Keep hidden slots in position so restoring a widget is predictable.
    let slot = 0;
    return widgets.map(w => w.visible ? visible[slot++] : w);
  }

  // Sizes use the existing 12-column grid. Allocate the remaining width to
  // automatic cards, preserving the requested order and any explicit sizes.
  function columns(widgets) {
    const spans = widgets.map(w => [4, 6, 8, 12].includes(w.span) ? w.span : 0);
    let start = 0;
    while (start < spans.length) {
      let used = 0, end = start;
      const autos = [];
      while (end < spans.length && used + (spans[end] || 4) <= 12) {
        if (!spans[end]) autos.push(end);
        used += spans[end] || 4;
        end++;
      }
      // Four automatic cards make two pairs, not three and a singleton.
      if (end - start === 3 && autos.length === 3 && (spans.length - start) % 2 === 0 &&
          (spans[end] || 4) <= 6) {
        end--;
        used -= 4;
        autos.pop();
      }
      for (const i of autos) spans[i] = 4 + Math.floor((12 - used) / autos.length);
      start = end;
    }
    return spans;
  }

  return { urlKey, uniqueLinks, migrateFrequent, spacesFrom, siteKey, groupByLink, duplicateInfo, moveVisible, columns };
})();
