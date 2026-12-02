"use client";
import { configureStore, createSlice } from "@reduxjs/toolkit";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// ---------- auth ----------
const authSlice = createSlice({
  name: "auth",
  initialState: { token: null, name: "", ready: false },
  reducers: {
    setAuth: (s, { payload }) => ({ token: payload.token, name: payload.name || "", ready: true }),
  },
});
export const hydrateAuth = () => (dispatch) =>
  dispatch(authSlice.actions.setAuth({ token: localStorage.getItem("hola_token"), name: localStorage.getItem("hola_name") }));
export const signIn = (data) => (dispatch) => {
  localStorage.removeItem("hola_own_company");
  try { sessionStorage.setItem("hola_land", "1"); } catch {}
  localStorage.setItem("hola_token", data.token);
  localStorage.setItem("hola_name", data.name);
  dispatch(authSlice.actions.setAuth(data));
};
// المالك بيدخل شركة عميل: بنحفظ جلسته الأصلية عشان يرجع لها بزر واحد
export const enterCompany = (data) => (dispatch) => {
  if (!localStorage.getItem("hola_owner_token")) {
    localStorage.setItem("hola_owner_token", localStorage.getItem("hola_token") || "");
    localStorage.setItem("hola_owner_name", localStorage.getItem("hola_name") || "");
  }
  localStorage.setItem("hola_in_company", data.company);
  localStorage.setItem("hola_token", data.token);
  localStorage.setItem("hola_name", data.name);
  dispatch(authSlice.actions.setAuth(data));
  dispatch(api.util.resetApiState());
};
export const leaveCompany = () => (dispatch, getState) => {
  const t = getState().auth.token, ot = localStorage.getItem("hola_owner_token"), on = localStorage.getItem("hola_owner_name") || "";
  if (t) fetch("/api/logout", { method: "POST", headers: { authorization: "Bearer " + t } }).catch(() => {});
  ["hola_owner_token", "hola_owner_name", "hola_in_company"].forEach((k) => localStorage.removeItem(k));
  if (ot) { localStorage.setItem("hola_token", ot); localStorage.setItem("hola_name", on); dispatch(authSlice.actions.setAuth({ token: ot, name: on })); }
  else dispatch(signOut());
  dispatch(api.util.resetApiState());
};
export const signOut = () => (dispatch, getState) => {
  const t = getState().auth.token;
  if (t) fetch("/api/logout", { method: "POST", headers: { authorization: "Bearer " + t } }).catch(() => {});
  localStorage.removeItem("hola_token");
  localStorage.removeItem("hola_name");
  ["hola_owner_token", "hola_owner_name", "hola_in_company", "hola_own_company"].forEach((k) => localStorage.removeItem(k));
  dispatch(authSlice.actions.setAuth({ token: null }));
  dispatch(api.util.resetApiState());
};

// ---------- ui ----------
const uiSlice = createSlice({
  name: "ui",
  initialState: { collapsed: false, toasts: [], approval: null },
  reducers: {
    toggleSidebar: (s) => { s.collapsed = !s.collapsed; },
    setApproval: (s, { payload }) => { s.approval = payload; },
    addToast: (s, { payload }) => { s.toasts.push(payload); },
    removeToast: (s, { payload }) => { s.toasts = s.toasts.filter((t) => t.id !== payload); },
  },
});
export const { toggleSidebar, setApproval } = uiSlice.actions;
export const toast = (msg, type = "ok") => (dispatch) => {
  const id = Date.now() + Math.random();
  dispatch(uiSlice.actions.addToast({ id, msg, type }));
  setTimeout(() => dispatch(uiSlice.actions.removeToast(id)), 4000);
};

// ---------- API (RTK Query) ----------
const raw = fetchBaseQuery({
  baseUrl: "/api",
  prepareHeaders: (h, { getState }) => {
    const t = getState().auth.token;
    if (t) h.set("authorization", "Bearer " + t);
    return h;
  },
});
const baseQuery = async (args, store, extra) => {
  const res = await raw(args, store, extra);
  if (res.error?.status === 401 && store.getState().auth.token) store.dispatch(signOut());
  return res;
};
const get = (url) => ({ query: (arg) => (typeof url === "function" ? url(arg) : url), providesTags: ["Data"] });
const send = (fn) => ({ query: fn, invalidatesTags: ["Data"] });
const post = (url) => send((body) => ({ url, method: "POST", body }));
const range = (url) => ({ from, to } = {}) => ({ url, params: { from: from || undefined, to: to || undefined } });

export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Data"],
  endpoints: (b) => ({
    login: b.mutation({ query: (body) => ({ url: "/login", method: "POST", body }) }),
    register: b.mutation({ query: (body) => ({ url: "/register", method: "POST", body }) }),
    getMe: b.query(get("/me")),
    changePassword: b.mutation(send((body) => ({ url: "/me/password", method: "PUT", body }))),
    updateProfile: b.mutation(send((body) => ({ url: "/me/profile", method: "PUT", body }))),
    getAvatar: b.query(get("/me/avatar")),
    setAvatar: b.mutation(send((avatar) => ({ url: "/me/avatar", method: "PUT", body: { avatar } }))),
    getSessions: b.query(get("/me/sessions")),
    revokeSession: b.mutation(send((sid) => ({ url: `/me/sessions/${sid}`, method: "DELETE" }))),
    revokeOtherSessions: b.mutation(send(() => ({ url: "/me/sessions", method: "DELETE" }))),
    getMyActivity: b.query(get("/me/activity")),
    getTenants: b.query(get("/platform/tenants")),
    createTenant: b.mutation(post("/platform/tenants")),
    enterTenant: b.mutation(send(({ id }) => ({ url: `/platform/tenants/${id}/enter`, method: "POST" }))),
    tenantAccess: b.mutation(send(({ id, new_password }) => ({ url: `/platform/tenants/${id}/access`, method: "POST", body: { new_password } }))),
    deleteTenant: b.mutation(send(({ id, confirm }) => ({ url: `/platform/tenants/${id}`, method: "DELETE", body: { confirm } }))),
    updateTenant: b.mutation(send(({ id, ...body }) => ({ url: `/platform/tenants/${id}`, method: "PUT", body }))),
    getUsers: b.query(get("/users")),
    addUser: b.mutation(post("/users")),
    rejectSignup: b.mutation(send((id) => ({ url: `/users/${id}/request`, method: "DELETE" }))),
    updateUser: b.mutation(send(({ id, ...body }) => ({ url: `/users/${id}`, method: "PUT", body }))),
    getSettings: b.query(get("/settings")),
    saveSettings: b.mutation(send((body) => ({ url: "/settings", method: "PUT", body }))),
    getDashboard: b.query(get("/dashboard")),
    getReports: b.query(get(range("/reports"))),
    getAccounts: b.query(get("/accounts")),
    addAccount: b.mutation(post("/accounts")),
    getLedger: b.query(get(({ id, ...r }) => range(`/accounts/${id}/ledger`)(r))),
    getEntries: b.query(get("/entries")),
    getEntry: b.query(get((id) => `/entries/${id}`)),
    addEntry: b.mutation(post("/entries")),
    postEntry: b.mutation(send((id) => ({ url: `/entries/${id}/post`, method: "POST" }))),
    reverseEntry: b.mutation(send((id) => ({ url: `/entries/${id}/reverse`, method: "POST" }))),
    deleteEntry: b.mutation(send((id) => ({ url: `/entries/${id}`, method: "DELETE" }))),
    getContacts: b.query(get("/contacts")),
    addContact: b.mutation(post("/contacts")),
    updateContact: b.mutation(send(({ id, ...body }) => ({ url: `/contacts/${id}`, method: "PUT", body }))),
    getStatement: b.query(get(({ id, ...r }) => range(`/contacts/${id}/statement`)(r))),
    getReps: b.query(get("/reps")),
    addRep: b.mutation(post("/reps")),
    updateRep: b.mutation(send(({ id, ...body }) => ({ url: `/reps/${id}`, method: "PUT", body }))),
    getRepReport: b.query(get((id) => `/reps/${id}/report`)),
    getProducts: b.query(get("/products")),
    addProduct: b.mutation(post("/products")),
    updateProduct: b.mutation(send(({ id, ...body }) => ({ url: `/products/${id}`, method: "PUT", body }))),
    getInvoices: b.query(get((kind) => `/invoices?kind=${kind}`)),
    getInvoice: b.query(get((id) => `/invoices/${id}`)),
    addInvoice: b.mutation(post("/invoices")),
    returnInvoice: b.mutation(send(({ id, ...body }) => ({ url: `/invoices/${id}/return`, method: "POST", body }))),
    getBackups: b.query(get("/backup")),
    getQuotes: b.query(get("/quotes")),
    getQuote: b.query(get((id) => `/quotes/${id}`)),
    addQuote: b.mutation(post("/quotes")),
    setQuoteStatus: b.mutation(send(({ id, status }) => ({ url: `/quotes/${id}/status`, method: "PUT", body: { status } }))),
    convertQuote: b.mutation(send(({ id, ...body }) => ({ url: `/quotes/${id}/convert`, method: "POST", body }))),
    getRecurring: b.query(get("/recurring")),
    saveRecurring: b.mutation(send(({ id, ...body }) => ({ url: id ? `/recurring/${id}` : "/recurring", method: id ? "PUT" : "POST", body }))),
    runRecurring: b.mutation(post("/recurring/run")),
    getAttachments: b.query(get(({ ref_type, ref_id }) => `/attachments?ref_type=${ref_type}&ref_id=${ref_id}`)),
    addAttachment: b.mutation(post("/attachments")),
    getClosings: b.query(get("/cash-closings")),
    closeCash: b.mutation(post("/cash-closings")),
    getCounts: b.query(get("/stock-counts")),
    getCount: b.query(get((id) => `/stock-counts/${id}`)),
    addCount: b.mutation(post("/stock-counts")),
    saveCount: b.mutation(send(({ id, ...body }) => ({ url: `/stock-counts/${id}`, method: "PUT", body }))),
    decideCount: b.mutation(send(({ id, approve, note }) => ({ url: `/stock-counts/${id}/${approve ? "approve" : "reject"}`, method: "POST", body: { note } }))),
    getForecast: b.query(get("/forecast")),
    search: b.query({ query: (q) => ({ url: "/search", params: { q } }), keepUnusedDataFor: 10 }),
    getCollections: b.query(get((kind) => `/collections?kind=${kind}`)),
    getAlerts: b.query({ query: () => "/alerts", providesTags: ["Data"], keepUnusedDataFor: 30 }),
    getApprovals: b.query(get("/approvals")),
    requestApproval: b.mutation(post("/approvals")),
    approve: b.mutation(send(({ id, note }) => ({ url: `/approvals/${id}/approve`, method: "POST", body: { note } }))),
    reject: b.mutation(send(({ id, note }) => ({ url: `/approvals/${id}/reject`, method: "POST", body: { note } }))),
    makeBackup: b.mutation(post("/backup")),
    resetData: b.mutation(post("/admin/reset")),
    payInvoice: b.mutation(send(({ id, ...body }) => ({ url: `/invoices/${id}/pay`, method: "POST", body }))),
    getExpenses: b.query(get("/expenses")),
    addExpense: b.mutation(post("/expenses")),
    importAccounts: b.mutation(post("/import/accounts")),
    importEntries: b.mutation(post("/import/entries")),
    importOpening: b.mutation(post("/import/opening")),
    getTreasury: b.query(get((account) => (account ? `/treasury?account=${account}` : "/treasury"))),
    getCashLedger: b.query(get(({ id, ...r }) => range(`/treasury/${id}/ledger`)(r))),
    addCashAccount: b.mutation(post("/treasury/accounts")),
    getVoucher: b.query(get((id) => `/vouchers/${id}`)),
    addVoucher: b.mutation(post("/vouchers")),
    getEmployees: b.query(get("/employees")),
    getPayrollSettings: b.query(get("/payroll-settings")),
    savePayrollSettings: b.mutation(send((body) => ({ url: "/payroll-settings", method: "PUT", body }))),
    getAssets: b.query(get("/assets")),
    getAsset: b.query(get((id) => `/assets/${id}`)),
    addAsset: b.mutation(post("/assets")),
    updateAsset: b.mutation(send(({ id, ...body }) => ({ url: `/assets/${id}`, method: "PUT", body }))),
    deleteAsset: b.mutation(send((id) => ({ url: `/assets/${id}`, method: "DELETE" }))),
    disposeAsset: b.mutation(send(({ id, ...body }) => ({ url: `/assets/${id}/dispose`, method: "POST", body }))),
    depreciateAssets: b.mutation(send(() => ({ url: "/assets-depreciate", method: "POST" }))),
    getCommissions: b.query(get((month) => (month ? `/commissions?month=${month}` : "/commissions"))),
    getCommissionRates: b.query(get("/commissions/rates")),
    saveCommissionRates: b.mutation(send((body) => ({ url: "/commissions/rates", method: "PUT", body }))),
    getCommissionPreview: b.query(get((month) => `/commissions/preview?month=${month}`)),
    calcCommissions: b.mutation(post("/commissions/calc")),
    addCommission: b.mutation(post("/commissions")),
    payCommission: b.mutation(send(({ id, ...body }) => ({ url: `/commissions/${id}/pay`, method: "POST", body }))),
    deleteCommission: b.mutation(send((id) => ({ url: `/commissions/${id}`, method: "DELETE" }))),
    addEmployee: b.mutation(post("/employees")),
    updateEmployee: b.mutation(send(({ id, ...body }) => ({ url: `/employees/${id}`, method: "PUT", body }))),
    getAdvances: b.query(get("/advances")),
    addAdvance: b.mutation(post("/advances")),
    getPayrolls: b.query(get("/payroll")),
    getPayroll: b.query(get((id) => `/payroll/${id}`)),
    addPayroll: b.mutation(post("/payroll")),
    updatePayrollLine: b.mutation(send(({ id, line, ...body }) => ({ url: `/payroll/${id}/lines/${line}`, method: "PUT", body }))),
    postPayroll: b.mutation(send((id) => ({ url: `/payroll/${id}/post`, method: "POST" }))),
    payPayroll: b.mutation(send(({ id, ...body }) => ({ url: `/payroll/${id}/pay`, method: "POST", body }))),
    deletePayroll: b.mutation(send((id) => ({ url: `/payroll/${id}`, method: "DELETE" }))),
    getAudit: b.query({ query: (q) => ({ url: "/audit", params: { q: q || undefined } }), providesTags: ["Data"] }),
  }),
});

export const makeStore = () =>
  configureStore({
    reducer: { auth: authSlice.reducer, ui: uiSlice.reducer, [api.reducerPath]: api.reducer },
    middleware: (getDefault) => getDefault().concat(api.middleware),
  });
