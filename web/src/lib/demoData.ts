import { Item } from "./db";

// Demo data for testing the UI without backend
export const demoItems: Item[] = [
  {
    id: "1",
    source: "assignments",
    course_code: "GEOD-302-1-S2-2425",
    title: "Geodetic Survey Project Report",
    url: "https://sakai.ug.edu.gh/portal/site/GEOD-302-1-S2-2425/tool/12345",
    due_at: new Date(Date.now() + 2 * 3600 * 1000).toISOString(), // Due in 2 hours
    posted_at: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString(), // Posted 7 days ago
    status: "open",
    fingerprint: "demo-1",
  },
  {
    id: "2",
    source: "tests",
    course_code: "GEOD-304-1-S2-2425",
    title: "Midterm Examination - Cartography",
    url: "https://sakai.ug.edu.gh/portal/site/GEOD-304-1-S2-2425/tool/67890",
    due_at: new Date(Date.now() + 5 * 3600 * 1000).toISOString(), // Due in 5 hours
    posted_at: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(), // Posted 3 days ago
    status: "open",
    fingerprint: "demo-2",
  },
  {
    id: "3",
    source: "assignments",
    course_code: "GEOD-305-1-S1-2425",
    title: "Group Presentation on Remote Sensing",
    url: "https://sakai.ug.edu.gh/portal/site/GEOD-305-1-S1-2425/tool/54321",
    due_at: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(), // Due in 2 days
    posted_at: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(), // Posted 5 days ago
    status: "open",
    fingerprint: "demo-3",
  },
  {
    id: "4",
    source: "assignments",
    course_code: "GEOD-302-1-S2-2425",
    title: "INTERIM ASSESSMENT - Field Work Analysis",
    url: "https://sakai.ug.edu.gh/portal/site/GEOD-302-1-S2-2425/tool/98765",
    due_at: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(), // Due in 5 days
    posted_at: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(), // Posted 2 days ago
    status: "open",
    fingerprint: "demo-4",
  },
  {
    id: "5",
    source: "tests",
    course_code: "GEOD-304-1-S2-2425",
    title: "Quiz: Map Projections and Coordinate Systems",
    url: "https://sakai.ug.edu.gh/portal/site/GEOD-304-1-S2-2425/tool/11223",
    due_at: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(), // Due in 1 week
    posted_at: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(), // Posted 1 day ago
    status: "open",
    fingerprint: "demo-5",
  },
  {
    id: "6",
    source: "assignments",
    course_code: "GEOD-305-1-S1-2425",
    title: "Laboratory Exercise: GPS Data Processing",
    url: "https://sakai.ug.edu.gh/portal/site/GEOD-305-1-S1-2425/tool/44556",
    due_at: new Date(Date.now() + 10 * 24 * 3600 * 1000).toISOString(), // Due in 10 days
    posted_at: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString(), // Posted 4 days ago
    status: "open",
    fingerprint: "demo-6",
  },
  {
    id: "7",
    source: "assignments",
    course_code: "GEOD-302-1-S2-2425",
    title: "Research Paper: Modern Surveying Techniques",
    url: "https://sakai.ug.edu.gh/portal/site/GEOD-302-1-S2-2425/tool/77889",
    due_at: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString(), // Due in 2 weeks
    posted_at: new Date(Date.now() - 6 * 24 * 3600 * 1000).toISOString(), // Posted 6 days ago
    status: "open",
    fingerprint: "demo-7",
  },
  {
    id: "8",
    source: "tests",
    course_code: "GEOD-305-1-S1-2425",
    title: "Final Examination - GIS Applications",
    url: "https://sakai.ug.edu.gh/portal/site/GEOD-305-1-S1-2425/tool/33445",
    due_at: new Date(Date.now() + 21 * 24 * 3600 * 1000).toISOString(), // Due in 3 weeks
    posted_at: new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString(), // Posted 8 days ago
    status: "open",
    fingerprint: "demo-8",
  },
  {
    id: "9",
    source: "assignments",
    course_code: "GEOD-304-1-S2-2425",
    title: "Case Study: Urban Planning with GIS",
    url: null, // No URL available
    due_at: null, // No due date
    posted_at: new Date(Date.now() - 9 * 24 * 3600 * 1000).toISOString(), // Posted 9 days ago
    status: "open",
    fingerprint: "demo-9",
  },
  {
    id: "10",
    source: "assignments",
    course_code: "GEOD-302-1-S2-2425",
    title: "Group Work - Topographic Mapping Exercise",
    url: "https://sakai.ug.edu.gh/portal/site/GEOD-302-1-S2-2425/tool/66778",
    due_at: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(), // Overdue by 2 days
    posted_at: new Date(Date.now() - 12 * 24 * 3600 * 1000).toISOString(), // Posted 12 days ago
    status: "open",
    fingerprint: "demo-10",
  },
];
