// Small line drawings share the dimensions of an icon in the toolbar.
const shapes = {
 book:'<path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15"/>',
 arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
 back:'<path d="M21 12H4m7-7-7 7 7 7"/>',
 go:'<path d="M5 19 19 5M6 5h13v13"/>',
 angle:'<path d="M2 19h20M2 19 18 3M10 11q4 3 4 8"/>',
 pencil:'<path d="m14 5 5 5m-17 12 6-1L22 7l-5-5L3 16z"/>',
 refresh:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m-7 3h2"/>',
 print:'<path d="M6 8V3h12v5M6 18H2V8h20v10h-4M6 14h12v7H6zm11-3h1"/>',
 down:'<path d="M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1"/>',
 dice:'<rect x="4" y="4" width="16" height="16" rx="3" transform="rotate(11 12 12)"/><path stroke-width="3" d="M9 8h.01M12 12h.01M15 16h.01"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 bulb:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9H9zm1 4h4"/>',
};
export function icon(id, size=20) {
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+shapes[id]+'</svg>';
}
