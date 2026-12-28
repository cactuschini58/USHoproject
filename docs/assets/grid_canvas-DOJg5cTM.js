import { _t as require_react, gt as require_jsx_runtime, i as subscribeControlRoomMetrics, n as logoutControlRoom, o as filterFreshActiveSessions, s as formatRelativeActivity, vt as __toESM } from "./index-KS9KSypL.js";
// src/assets/theme/tokens/surfaces/grid_canvas.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var SECTION_LABELS = {
	home: "Inici",
	"new-arrivals": "Roba nova",
	"tops-hoodies": "Tops i dessuadores",
	"bottoms-denim": "Pantalons i denim",
	outerwear: "Jaquetes",
	footwear: "Calçat",
	accessories: "Accessoris",
	furniture: "Mobles",
	dictionary: "Índex A-Z",
	search: "Cerca"
};
function GridCanvas({ authToken, currentSessionId, onExit }) {
	const [metric, setMetric] = import_react.useState(null);
	const [rawSessions, setRawSessions] = import_react.useState([]);
	const [nowMs, setNowMs] = import_react.useState(() => Date.now());
	const [syncError, setSyncError] = import_react.useState(null);
	import_react.useEffect(() => {
		const unsubscribe = subscribeControlRoomMetrics(authToken, {
			onMetric: (nextMetric) => {
				setMetric(nextMetric);
				setSyncError(null);
			},
			onSessions: (nextSessions) => {
				setRawSessions(nextSessions);
				setSyncError(null);
			},
			onError: (msg) => {
				setSyncError(msg);
			},
			onUnauthorized: () => {
				onExit();
			}
		});
		const clockId = window.setInterval(() => {
			setNowMs(Date.now());
		}, 1e4);
		return () => {
			unsubscribe();
			window.clearInterval(clockId);
		};
	}, [authToken, onExit]);
	const handleExit = () => {
		logoutControlRoom(authToken);
		onExit();
	};
	const activeSessions = import_react.useMemo(() => filterFreshActiveSessions(rawSessions, nowMs), [rawSessions, nowMs]);
	const desktopCount = activeSessions.filter((s) => s.deviceType === "desktop").length;
	const mobileCount = activeSessions.filter((s) => s.deviceType === "mobile").length;
	const isLoading = metric === null && syncError === null;
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "min-h-screen w-full bg-white text-black font-[Arial,Helvetica,sans-serif]",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "max-w-[960px] mx-auto px-5 sm:px-8 py-8 sm:py-12",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("header", {
					className: "flex items-center justify-between gap-4 pb-6 border-b border-neutral-200",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
						className: "font-[Arial,Helvetica,sans-serif] text-2xl sm:text-[28px] font-bold tracking-tight text-black leading-tight",
						children: "Sala de control"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "mt-1 text-sm text-neutral-600",
						children: "Activitat en temps real de la web"
					})] }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: handleExit,
						className: "min-h-[42px] px-4 py-2 text-sm font-normal text-black bg-white hover:bg-neutral-100 border border-neutral-300 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black",
						children: "Tancar i sortir"
					})]
				}),
				syncError && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					role: "alert",
					className: "mt-6 p-4 border border-neutral-300 bg-white text-sm text-black rounded-md",
					children: "Error de connexió amb les dades en directe. Torna-ho a provar en uns segons."
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
					"aria-label": "Resum de visites",
					className: "mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bg-white border border-neutral-200 rounded-md p-6",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs uppercase tracking-wider text-neutral-500",
									children: "Actives ara"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									"data-testid": "control-active-count",
									className: "mt-2 text-4xl font-bold tabular-nums text-black",
									children: isLoading ? "—" : activeSessions.length.toLocaleString("ca-ES")
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
									className: "mt-2 text-xs text-neutral-500 tabular-nums",
									children: [
										"Ordinador: ",
										desktopCount,
										" · Mòbil: ",
										mobileCount
									]
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bg-white border border-neutral-200 rounded-md p-6",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs uppercase tracking-wider text-neutral-500",
									children: "Total persones que han entrat"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									"data-testid": "control-total-visits",
									className: "mt-2 text-4xl font-bold tabular-nums text-black",
									children: isLoading ? "—" : (metric?.totalVisits ?? 0).toLocaleString("ca-ES")
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "mt-2 text-xs text-neutral-500",
									children: "Total d'entrades registrades"
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bg-white border border-neutral-200 rounded-md p-6",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs uppercase tracking-wider text-neutral-500",
									children: "Visitants únics"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									"data-testid": "control-unique-visitors",
									className: "mt-2 text-4xl font-bold tabular-nums text-black",
									children: isLoading ? "—" : (metric?.uniqueVisitors ?? 0).toLocaleString("ca-ES")
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "mt-2 text-xs text-neutral-500",
									children: "Dispositius diferents"
								})
							]
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
					"aria-label": "Sessions actives",
					className: "mt-10",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center justify-between gap-4 pb-3 border-b border-neutral-200",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
							className: "font-[Arial,Helvetica,sans-serif] text-base font-bold text-black",
							children: [
								"Persones actives (",
								activeSessions.length,
								")"
							]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "text-xs text-neutral-500 tabular-nums whitespace-nowrap",
							children: "Actualització automàtica"
						})]
					}), activeSessions.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "py-8 text-sm text-neutral-500",
						children: isLoading ? "Carregant dades..." : "No hi ha sessions actives en aquest moment."
					}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ import_jsx_runtime.jsxs("table", {
							className: "w-full text-left border-collapse text-sm",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("thead", { children: /* @__PURE__ */ import_jsx_runtime.jsxs("tr", {
								className: "border-b border-neutral-200 text-xs text-neutral-500",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("th", {
										className: "py-3 pr-4 font-normal whitespace-nowrap",
										children: "Sessió"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("th", {
										className: "py-3 px-4 font-normal whitespace-nowrap",
										children: "Secció"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("th", {
										className: "py-3 px-4 font-normal whitespace-nowrap",
										children: "Dispositiu"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("th", {
										className: "py-3 pl-4 font-normal text-right whitespace-nowrap",
										children: "Activitat"
									})
								]
							}) }), /* @__PURE__ */ import_jsx_runtime.jsx("tbody", { children: activeSessions.map((session) => {
								const isSelf = session.sessionId === currentSessionId;
								const sectionLabel = SECTION_LABELS[session.currentSection] ?? session.currentSection;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("tr", {
									className: "border-b border-neutral-100 text-black",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("td", {
											className: "py-3 pr-4 tabular-nums whitespace-nowrap",
											children: [session.sessionId.slice(0, 14), isSelf ? " (Tu)" : ""]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("td", {
											className: "py-3 px-4 whitespace-nowrap",
											children: sectionLabel
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("td", {
											className: "py-3 px-4 whitespace-nowrap",
											children: session.deviceType === "mobile" ? "Mòbil" : "Ordinador"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("td", {
											className: "py-3 pl-4 text-right tabular-nums text-neutral-600 whitespace-nowrap",
											children: formatRelativeActivity(session.lastSeenAtMs, nowMs)
										})
									]
								}, session.sessionId);
							}) })]
						})
					})]
				})
			]
		})
	});
}
export { GridCanvas as default };
