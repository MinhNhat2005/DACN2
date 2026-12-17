import { API } from "./api";
export const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem("token") || ""}`, "Content-Type": "application/json" });
export const currentUser = () => { try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; } };
export async function apiRequest(path, options={}) { const res=await fetch(`${API}${path}`,{...options,headers:{...authHeaders(),...(options.headers||{})}}); const data=await res.json().catch(()=>({})); if(!res.ok) throw new Error(data.error || `HTTP ${res.status}`); return data; }
