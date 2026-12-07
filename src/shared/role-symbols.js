// Geometry from reference/stitch/developer_handoff_ideacourt_future_tribunal.md.
const path = d => ['path', { d }]
const circle = (cx, cy, r) => ['circle', { cx, cy, r }]
const rect = (x, y, width, height, rx) => ['rect', { x, y, width, height, ...(rx ? { rx } : {}) }]

export const roleSymbols = {
  judge: [path('M12 3v18M5 7h14M5 7l-2 6h4l-2-6ZM19 7l-2 6h4l-2-6ZM8 21h8')],
  prosecutor: [path('M12 3L3 20h18L12 3zM12 9v5M12 17h.01')],
  defense: [path('M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z')],
  factchecker: [circle(11, 11, 7), path('M21 21l-4.35-4.35M8 11l2 2 4-4')],
  investor: [path('M3 17l6-6 4 4 8-8M17 7h4v4')],
  technical: [rect(7, 7, 10, 10, 1), path('M12 2v5M12 17v5M2 12h5M17 12h5')],
  user: [circle(12, 8, 4), path('M5 20a7 7 0 0114 0')],
  critic: [circle(12, 12, 9), path('M9.5 9a2.5 2.5 0 015 0c0 1.5-2.5 2-2.5 4M12 17h.01')],
  visionary: [path('M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z')],
  realist: [rect(4, 4, 16, 16), path('M4 12h16M12 4v16')],
  psychologist: [path('M21 12a8 8 0 01-8 8H5l-2 2V12a8 8 0 0118 0zM8 12h8')],
  competitor: [path('M16 3h5v5M8 3H3v5M21 3l-7 7M3 3l7 7M12 10v11')],
}
