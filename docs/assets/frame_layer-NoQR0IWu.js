import { _t as require_react, a as unlockControlRoom, c as ShieldCheck, d as ArrowLeft, f as createLucideIcon, gt as require_jsx_runtime, l as LoaderCircle, p as motion, r as setupControlPasscode, t as fetchControlAuthStatus, u as Eye, vt as __toESM } from "./index-KS9KSypL.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var EyeOff = createLucideIcon("eye-off", [
	["path", {
		d: "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",
		key: "ct8e1f"
	}],
	["path", {
		d: "M14.084 14.158a3 3 0 0 1-4.242-4.242",
		key: "151rxh"
	}],
	["path", {
		d: "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",
		key: "13bj9a"
	}],
	["path", {
		d: "m2 2 20 20",
		key: "1ooewy"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var KeyRound = createLucideIcon("key-round", [["path", {
	d: "M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",
	key: "1s6t7t"
}], ["circle", {
	cx: "16.5",
	cy: "7.5",
	r: ".5",
	fill: "currentColor",
	key: "w0ekpg"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var LockOpen = createLucideIcon("lock-open", [["rect", {
	width: "18",
	height: "11",
	x: "3",
	y: "11",
	rx: "2",
	ry: "2",
	key: "1w4ew1"
}], ["path", {
	d: "M7 11V7a5 5 0 0 1 9.9-1",
	key: "1mm8w8"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Lock = createLucideIcon("lock", [["rect", {
	width: "18",
	height: "11",
	x: "3",
	y: "11",
	rx: "2",
	ry: "2",
	key: "1w4ew1"
}], ["path", {
	d: "M7 11V7a5 5 0 0 1 10 0v4",
	key: "fwvmzm"
}]]);
// src/assets/theme/tokens/surfaces/frame_layer.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var EASE_OUT = [
	.22,
	1,
	.36,
	1
];
var ARCHIVE_NUMERALS = Array.from({ length: 24 }, (_, idx) => idx);
function FrameLayer({ onClose, onAuthenticated }) {
	const [mode, setMode] = import_react.useState("loading");
	const [inputCode, setInputCode] = import_react.useState("");
	const [confirmCode, setConfirmCode] = import_react.useState("");
	const [showCode, setShowCode] = import_react.useState(false);
	const [submitting, setSubmitting] = import_react.useState(false);
	const [errorMessage, setErrorMessage] = import_react.useState(null);
	const [shakeTick, setShakeTick] = import_react.useState(0);
	const inputRef = import_react.useRef(null);
	import_react.useEffect(() => {
		let cancelled = false;
		fetchControlAuthStatus().then((status) => {
			if (cancelled) return;
			if (!status) {
				setMode("offline");
				return;
			}
			setMode(status.configured ? "unlock" : "setup");
		});
		return () => {
			cancelled = true;
		};
	}, []);
	const triggerError = (message) => {
		setErrorMessage(message);
		setShakeTick((n) => n + 1);
		inputRef.current?.focus();
	};
	const handleSubmit = async (event) => {
		event.preventDefault();
		if (submitting || mode === "loading" || mode === "offline") return;
		const trimmed = inputCode.trim();
		if (!trimmed) {
			triggerError("Please enter an access key.");
			return;
		}
		if (mode === "setup") {
			if (trimmed.length < 8) {
				triggerError("Choose an access key with at least 8 characters.");
				return;
			}
			if (trimmed !== confirmCode.trim()) {
				triggerError("Access keys do not match.");
				return;
			}
			setSubmitting(true);
			const outcome = await setupControlPasscode(trimmed);
			setSubmitting(false);
			if (outcome.ok) {
				setErrorMessage(null);
				setInputCode("");
				setConfirmCode("");
				onAuthenticated(outcome.token);
				return;
			}
			if (outcome.code === "already_configured") {
				setMode("unlock");
				setConfirmCode("");
			}
			triggerError(outcome.error);
			return;
		}
		setSubmitting(true);
		const outcome = await unlockControlRoom(trimmed);
		setSubmitting(false);
		if (outcome.ok) {
			setErrorMessage(null);
			setInputCode("");
			onAuthenticated(outcome.token);
			return;
		}
		if (outcome.code === "setup_required") setMode("setup");
		triggerError(outcome.error);
		inputRef.current?.select();
	};
	return /* @__PURE__ */ import_jsx_runtime.jsx("section", {
		"aria-label": "Private access gate",
		className: "min-h-[72vh] flex items-center justify-center py-8 sm:py-14",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs(motion.div, {
			initial: {
				opacity: 0,
				y: 12
			},
			animate: shakeTick > 0 ? {
				opacity: 1,
				y: 0,
				x: [
					0,
					-8,
					8,
					-5,
					5,
					0
				]
			} : {
				opacity: 1,
				y: 0,
				x: 0
			},
			transition: {
				duration: shakeTick > 0 ? .28 : .24,
				ease: EASE_OUT
			},
			className: "w-full max-w-lg bg-[#FFFDF9] border border-[#E6DAC7] rounded-[28px] p-6 sm:p-10 shadow-[0_24px_60px_rgba(44,30,22,0.07)]",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-between gap-4 pb-6 border-b border-[#EFE6DA]",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#8F6341] whitespace-nowrap",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "w-5 h-px bg-[#C7A17B] shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Private Access" })]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onClose,
						className: "inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#6B5344] hover:text-[#2C1E16] hover:bg-[#F4EDE3] rounded-xl transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341]",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Return to Catalog" })]
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "pt-7 space-y-3",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
						className: "font-display text-3xl sm:text-4xl font-semibold text-[#2C1E16] tracking-[-0.02em] leading-[1.08]",
						children: mode === "setup" ? "Configure Access Key" : "Enter Access Code"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-sm text-[#6B5344] leading-relaxed",
						children: mode === "setup" ? "No server access key is configured yet. Set a private access key (min. 8 characters) to claim control room access for this session, or set CONTROL_ROOM_ACCESS_KEY in your server environment." : mode === "offline" ? "Private control room verification requires the backend server and is disabled in static-only preview." : "Enter your server-verified access code below to open the private control page."
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					"aria-hidden": "true",
					className: "mt-6 py-3.5 px-4 bg-[#FAF6F0] border border-[#EFE6DA] rounded-2xl grid grid-cols-8 gap-y-2 text-center font-mono text-[11px] tabular-nums text-[#A68E7A] select-none",
					children: ARCHIVE_NUMERALS.map((num) => /* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: num === 22 ? "inline-flex items-center justify-center w-5 h-5 mx-auto rounded-full border border-[#8F6341] text-[#4E3629] font-semibold" : "inline-flex items-center justify-center h-5",
						children: num
					}, num))
				}),
				mode === "loading" ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "mt-8 py-6 flex items-center justify-center gap-2 text-sm text-[#6B5344]",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, {
						className: "w-4 h-4 animate-spin text-[#8F6341]",
						"aria-hidden": "true"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Verifying server security status..." })]
				}) : mode === "offline" ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "mt-6 p-4 rounded-2xl bg-[#FAF6F0] border border-[#DFD1BC] text-xs text-[#6B5344]",
					children: "No access keys are stored in the browser. Open the app through the backend server to authenticate securely."
				}) : /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: handleSubmit,
					className: "mt-6 space-y-4",
					noValidate: true,
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "atelier-access-code",
								className: "block text-xs font-semibold text-[#4E3629]",
								children: mode === "setup" ? "New Access Key" : "Access Code"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "relative",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx(KeyRound, {
										className: "w-4 h-4 text-[#9C7350] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none",
										"aria-hidden": "true"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										ref: inputRef,
										id: "atelier-access-code",
										type: showCode ? "text" : "password",
										value: inputCode,
										onChange: (e) => {
											setInputCode(e.target.value);
											if (errorMessage) setErrorMessage(null);
										},
										placeholder: mode === "setup" ? "Minimum 8 characters..." : "Enter code...",
										autoComplete: "off",
										autoCorrect: "off",
										spellCheck: false,
										autoFocus: true,
										disabled: submitting,
										"aria-invalid": Boolean(errorMessage),
										"aria-describedby": errorMessage ? "atelier-code-error" : void 0,
										className: `w-full min-h-[46px] pl-10 pr-11 py-2.5 text-sm bg-[#FAF6F0] focus:bg-[#FFFDF9] border rounded-2xl text-[#2C1E16] placeholder:text-[#A68E7A] focus:outline-none focus:ring-2 transition-colors ${errorMessage ? "border-[#B84A39] focus:border-[#B84A39] focus:ring-[#B84A39]/20" : "border-[#DFD1BC] focus:border-[#8F6341] focus:ring-[#B68B64]/20"}`
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setShowCode((v) => !v),
										"aria-label": showCode ? "Hide access code" : "Show access code",
										className: "absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#6B5344] hover:text-[#2C1E16] rounded-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341]",
										children: showCode ? /* @__PURE__ */ import_jsx_runtime.jsx(EyeOff, { className: "w-4 h-4" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Eye, { className: "w-4 h-4" })
									})
								]
							})]
						}),
						mode === "setup" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "atelier-access-code-confirm",
								className: "block text-xs font-semibold text-[#4E3629]",
								children: "Confirm Access Key"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								id: "atelier-access-code-confirm",
								type: showCode ? "text" : "password",
								value: confirmCode,
								onChange: (e) => {
									setConfirmCode(e.target.value);
									if (errorMessage) setErrorMessage(null);
								},
								placeholder: "Re-enter access key...",
								autoComplete: "off",
								autoCorrect: "off",
								spellCheck: false,
								disabled: submitting,
								className: "w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#FAF6F0] focus:bg-[#FFFDF9] border border-[#DFD1BC] focus:border-[#8F6341] focus:ring-2 focus:ring-[#B68B64]/20 rounded-2xl text-[#2C1E16] placeholder:text-[#A68E7A] focus:outline-none transition-colors"
							})]
						}),
						errorMessage && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							id: "atelier-code-error",
							role: "alert",
							className: "text-xs font-medium text-[#A63A2B] flex items-center gap-1.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Lock, {
								className: "w-3.5 h-3.5 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: errorMessage })]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "submit",
							disabled: submitting,
							className: "btn-shine w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] disabled:opacity-60 rounded-2xl shadow-[0_10px_24px_rgba(78,54,41,0.18)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341] focus-visible:ring-offset-2",
							children: [submitting ? /* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, {
								className: "w-4 h-4 animate-spin text-[#DFB990]",
								"aria-hidden": "true"
							}) : mode === "setup" ? /* @__PURE__ */ import_jsx_runtime.jsx(ShieldCheck, {
								className: "w-4 h-4 text-[#DFB990]",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ import_jsx_runtime.jsx(LockOpen, {
								className: "w-4 h-4 text-[#DFB990]",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: submitting ? "Verifying..." : mode === "setup" ? "Save Key & Unlock" : "Unlock" })]
						})
					]
				})
			]
		}, shakeTick)
	});
}
export { FrameLayer as default };
