export const KIDS_ALLOWED = ["/kids-mode", "/kids", "/arabic", "/duas", "/surahs", "/prophets", "/asmaul-husna", "/tasbih", "/daily-quiz"];
export const kidsOn = (): boolean => { try { return JSON.parse(localStorage.getItem("li_kids") || "{}").on === true; } catch { return false; } };
