import { a as Search, c as ArrowLeft, ht as __toESM, i as formatCurrency, l as createLucideIcon, mt as require_react, n as ProductCard, o as Eye, pt as require_jsx_runtime, r as VERIFIED_YUPOO_SELLERS, s as ArrowUpRight, t as validateCollationPhrase, u as motion } from "./index-ChX1dRQN.js";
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
var SELLER_FILTER_GROUPS = [
	{
		id: "all",
		label: "All Sellers"
	},
	{
		id: "Clothing",
		label: "Clothing"
	},
	{
		id: "Shoes",
		label: "Shoes"
	},
	{
		id: "Accessories",
		label: "Accessories"
	},
	{
		id: "Watches",
		label: "Watches"
	},
	{
		id: "Jewelry",
		label: "Jewelry"
	}
];
function matchesSellerGroup(seller, group) {
	if (group === "all") return true;
	if (group === "Clothing") return seller.specialty === "Clothing" || seller.specialty === "Shoes & Clothing" || seller.specialty === "Clothing & Accessories";
	if (group === "Shoes") return seller.specialty === "Shoes" || seller.specialty === "Shoes & Clothing";
	if (group === "Accessories") return seller.specialty === "Accessories" || seller.specialty === "Clothing & Accessories";
	return seller.specialty === group;
}
function FrameLayer({ products, onClose, onQuickView, onOpenQcVault }) {
	const [inputCode, setInputCode] = import_react.useState("");
	const [showCode, setShowCode] = import_react.useState(false);
	const [errorMessage, setErrorMessage] = import_react.useState(null);
	const [shakeTick, setShakeTick] = import_react.useState(0);
	const [unlocked, setUnlocked] = import_react.useState(false);
	const [sellerFilter, setSellerFilter] = import_react.useState("all");
	const [sellerSearch, setSellerSearch] = import_react.useState("");
	const inputRef = import_react.useRef(null);
	const sellerItemCounts = import_react.useMemo(() => {
		const map = /* @__PURE__ */ new Map();
		for (const p of products) {
			const key = p.sourceSite || "";
			if (!key) continue;
			map.set(key, (map.get(key) ?? 0) + 1);
		}
		return map;
	}, [products]);
	const filteredSellers = import_react.useMemo(() => {
		const q = sellerSearch.trim().toLowerCase();
		return VERIFIED_YUPOO_SELLERS.filter((seller) => {
			if (!matchesSellerGroup(seller, sellerFilter)) return false;
			if (!q) return true;
			return `${seller.name} ${seller.specialty} ${seller.highlights}`.toLowerCase().includes(q);
		});
	}, [sellerFilter, sellerSearch]);
	const archivePieces = import_react.useMemo(() => {
		return products.filter((p) => {
			const hay = `${p.brand} ${p.name}`.toLowerCase();
			return hay.includes("maison") && hay.includes("mm6") ? true : p.brand.toLowerCase().includes("margiela");
		}).slice(0, 8);
	}, [products]);
	const handleSubmit = (event) => {
		event.preventDefault();
		const trimmed = inputCode.trim();
		if (!trimmed) {
			setErrorMessage("Please enter an access code.");
			setShakeTick((n) => n + 1);
			inputRef.current?.focus();
			return;
		}
		if (validateCollationPhrase(trimmed)) {
			setErrorMessage(null);
			setUnlocked(true);
			if (typeof window !== "undefined") window.scrollTo({
				top: 0,
				behavior: "auto"
			});
			return;
		}
		setErrorMessage("Invalid access code. Please try again.");
		setShakeTick((n) => n + 1);
		inputRef.current?.focus();
		inputRef.current?.select();
	};
	const handleLockAndExit = () => {
		setUnlocked(false);
		setInputCode("");
		setErrorMessage(null);
		onClose();
	};
	if (!unlocked) return /* @__PURE__ */ import_jsx_runtime.jsx("section", {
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
						className: "flex items-center gap-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#8F6341]",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "w-5 h-px bg-[#C7A17B]",
							"aria-hidden": "true"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Private Atelier" })]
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
						children: "Enter Access Code"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-sm text-[#6B5344] leading-relaxed",
						children: "This private room holds the direct 25-seller directory and curated archive notes. Enter your code below to continue."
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
				/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: handleSubmit,
					className: "mt-6 space-y-4",
					noValidate: true,
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "space-y-2",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "atelier-access-code",
								className: "block text-xs font-semibold text-[#4E3629]",
								children: "Access Code"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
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
										placeholder: "Enter code...",
										autoComplete: "off",
										autoCorrect: "off",
										spellCheck: false,
										autoFocus: true,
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
							}),
							errorMessage && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
								id: "atelier-code-error",
								role: "alert",
								className: "text-xs font-medium text-[#A63A2B] flex items-center gap-1.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Lock, {
									className: "w-3.5 h-3.5 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: errorMessage })]
							})
						]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "submit",
						className: "btn-shine w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] rounded-2xl shadow-[0_10px_24px_rgba(78,54,41,0.18)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341] focus-visible:ring-offset-2",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(LockOpen, {
							className: "w-4 h-4 text-[#DFB990]",
							"aria-hidden": "true"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Unlock" })]
					})]
				})
			]
		}, shakeTick)
	});
	const totalCatalogValue = products.reduce((sum, item) => sum + item.price, 0);
	const avgCatalogPrice = products.length > 0 ? totalCatalogValue / products.length : 0;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "space-y-10 pb-6",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
				className: "bg-[#FFFDF9] border border-[#E6DAC7] rounded-[28px] p-6 sm:p-10 shadow-[0_18px_48px_rgba(44,30,22,0.05)]",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex flex-col lg:flex-row lg:items-end justify-between gap-6",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "space-y-3 max-w-2xl",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#8F6341]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "w-6 h-px bg-[#C7A17B]",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Private Atelier · Unlocked" })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
								className: "font-display text-3xl sm:text-5xl font-semibold text-[#2C1E16] tracking-[-0.02em] leading-[1.06]",
								children: "Private Seller Directory & Archive"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
								className: "text-sm sm:text-base text-[#6B5344] leading-relaxed",
								children: [
									"Direct Yupoo index for all ",
									VERIFIED_YUPOO_SELLERS.length,
									" verified storefronts, access notes, and curated archival highlights from the live catalog."
								]
							})
						]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "flex flex-wrap items-center gap-3 shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: handleLockAndExit,
							className: "min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] rounded-xl transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341]",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Lock, {
								className: "w-3.5 h-3.5 text-[#DFB990]",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Lock & Exit" })]
						})
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "mt-8 pt-6 border-t border-[#EFE6DA] grid grid-cols-2 sm:grid-cols-4 gap-6",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#8E7666]",
							children: "Verified Sellers"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2C1E16]",
							children: VERIFIED_YUPOO_SELLERS.length
						})] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#8E7666]",
							children: "Live Catalog Items"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2C1E16]",
							children: products.length.toLocaleString()
						})] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#8E7666]",
							children: "Average Item Price"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2C1E16]",
							children: formatCurrency(avgCatalogPrice)
						})] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#8E7666]",
							children: "Archive Pieces"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2C1E16]",
							children: archivePieces.length
						})] })
					]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex flex-col md:flex-row md:items-end justify-between gap-4",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs font-medium tracking-[0.12em] uppercase text-[#8F6341]",
								children: "Direct Storefronts"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
								className: "font-display text-2xl sm:text-3xl font-semibold text-[#2C1E16]",
								children: [
									"All ",
									VERIFIED_YUPOO_SELLERS.length,
									" Verified Sellers"
								]
							})]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flex flex-col sm:flex-row items-stretch sm:items-center gap-3",
							children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "relative",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Search, {
									className: "w-4 h-4 text-[#9C7350] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									type: "search",
									value: sellerSearch,
									onChange: (e) => setSellerSearch(e.target.value),
									placeholder: "Filter sellers or brands...",
									"aria-label": "Filter verified sellers",
									className: "w-full sm:w-64 min-h-[42px] pl-10 pr-4 py-2 text-xs bg-[#FFFDF9] border border-[#E6DAC7] focus:border-[#8F6341] focus:ring-2 focus:ring-[#B68B64]/20 rounded-xl text-[#2C1E16] placeholder:text-[#A68E7A] focus:outline-none"
								})]
							})
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "flex items-center gap-1.5 overflow-x-auto pb-1",
						children: SELLER_FILTER_GROUPS.map((group) => {
							const active = sellerFilter === group.id;
							return /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => setSellerFilter(group.id),
								className: `min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341] ${active ? "bg-[#4E3629] text-[#FAF6F0]" : "bg-[#FFFDF9] text-[#6B5344] border border-[#E6DAC7] hover:bg-[#F4EDE3] hover:text-[#2C1E16]"}`,
								children: group.label
							}, group.id);
						})
					}),
					filteredSellers.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "bg-[#FFFDF9] border border-[#E6DAC7] rounded-2xl p-8 text-center text-sm text-[#6B5344]",
						children: "No verified sellers match that filter."
					}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
						children: filteredSellers.map((seller) => {
							const count = sellerItemCounts.get(seller.id) ?? 0;
							return /* @__PURE__ */ import_jsx_runtime.jsxs("article", {
								className: "bg-[#FFFDF9] border border-[#E6DAC7] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#C7A17B] transition-colors",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-2",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center justify-between gap-2 text-xs text-[#8E7666]",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: seller.specialty }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
												className: "font-mono tabular-nums",
												children: [
													count.toLocaleString(),
													" ",
													count === 1 ? "item" : "items"
												]
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
											className: "font-display text-xl font-semibold text-[#2C1E16]",
											children: seller.name
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-xs text-[#6B5344] leading-relaxed",
											children: seller.highlights
										}),
										seller.password && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "text-xs font-mono text-[#8F6341]",
											children: ["Access password: ", seller.password]
										})
									]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "pt-3 border-t border-[#F1E8DC] flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[11px] font-mono text-[#9C7350] truncate",
										children: new URL(seller.url).hostname
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("a", {
										href: seller.url,
										target: "_blank",
										rel: "noopener noreferrer",
										className: "inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#4E3629] hover:text-[#FAF6F0] bg-[#F4EDE3] hover:bg-[#4E3629] rounded-lg transition-colors whitespace-nowrap shrink-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Open Yupoo" }), /* @__PURE__ */ import_jsx_runtime.jsx(ArrowUpRight, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										})]
									})]
								})]
							}, seller.id);
						})
					})
				]
			}),
			archivePieces.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
				className: "space-y-5",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-xs font-medium tracking-[0.12em] uppercase text-[#8F6341]",
						children: "Atelier Selection"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "font-display text-2xl sm:text-3xl font-semibold text-[#2C1E16]",
						children: "Curated Archive Highlights"
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5",
					children: archivePieces.map((item) => /* @__PURE__ */ import_jsx_runtime.jsx(ProductCard, {
						item,
						onQuickView,
						onOpenQcVault
					}, item.id))
				})]
			})
		]
	});
}
export { FrameLayer as default };
