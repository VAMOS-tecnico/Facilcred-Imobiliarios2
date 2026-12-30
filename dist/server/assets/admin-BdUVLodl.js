import { a as __toESM, n as require_react } from "./jsx-runtime-D-Mh6w1I.js";
import { a as House, c as createLucideIcon, i as Plus, n as X, o as ChevronRight, r as Search, s as BuildingComplex, t as Photo } from "./Photo-DSm_DS5y.js";
import { i as jsxs, n as import_jsx_runtime, r as jsx } from "./router-CvjBQJOb.js";
// node_modules/lucide-react/dist/esm/icons/arrow-up-right.mjs
var __iconData$5 = {
	name: "arrow-up-right",
	size: 24,
	node: [["path", {
		d: "M7 7h10v10",
		key: "1tivn9"
	}], ["path", {
		d: "M7 17 17 7",
		key: "1vkiza"
	}]]
};
__iconData$5.node;
var ArrowUpRight = createLucideIcon(__iconData$5);
// node_modules/lucide-react/dist/esm/icons/inbox.mjs
var __iconData$4 = {
	name: "inbox",
	size: 24,
	node: [["polyline", {
		points: "22 12 16 12 14 15 10 15 8 12 2 12",
		key: "o97t9d"
	}], ["path", {
		d: "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11",
		key: "1gpv7n"
	}]]
};
__iconData$4.node;
var Inbox = createLucideIcon(__iconData$4);
// node_modules/lucide-react/dist/esm/icons/lock-keyhole.mjs
var __iconData$3 = {
	name: "lock-keyhole",
	size: 24,
	node: [
		["circle", {
			cx: "12",
			cy: "16",
			r: "1",
			key: "1au0dj"
		}],
		["rect", {
			x: "3",
			y: "10",
			width: "18",
			height: "12",
			rx: "2",
			key: "6s8ecr"
		}],
		["path", {
			d: "M7 10V7a5 5 0 0 1 10 0v3",
			key: "1pqi11"
		}]
	]
};
__iconData$3.node;
var LockKeyhole = createLucideIcon(__iconData$3);
// node_modules/lucide-react/dist/esm/icons/log-out.mjs
var __iconData$2 = {
	name: "log-out",
	size: 24,
	node: [
		["path", {
			d: "m16 17 5-5-5-5",
			key: "1bji2h"
		}],
		["path", {
			d: "M21 12H9",
			key: "dn1m92"
		}],
		["path", {
			d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",
			key: "1uf3rs"
		}]
	]
};
__iconData$2.node;
var LogOut = createLucideIcon(__iconData$2);
// node_modules/lucide-react/dist/esm/icons/refresh-cw.mjs
var __iconData$1 = {
	name: "refresh-cw",
	size: 24,
	node: [
		["path", {
			d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",
			key: "v9h5vc"
		}],
		["path", {
			d: "M21 3v5h-5",
			key: "1q7to0"
		}],
		["path", {
			d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",
			key: "3uifl3"
		}],
		["path", {
			d: "M8 16H3v5",
			key: "1cv678"
		}]
	]
};
__iconData$1.node;
var RefreshCw = createLucideIcon(__iconData$1);
// node_modules/lucide-react/dist/esm/icons/users.mjs
var __iconData = {
	name: "users",
	size: 24,
	node: [
		["path", {
			d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
			key: "1yyitq"
		}],
		["path", {
			d: "M16 3.128a4 4 0 0 1 0 7.744",
			key: "16gr8j"
		}],
		["path", {
			d: "M22 21v-2a4 4 0 0 0-3-3.87",
			key: "kshegd"
		}],
		["circle", {
			cx: "9",
			cy: "7",
			r: "4",
			key: "nufk8"
		}]
	]
};
__iconData.node;
var Users = createLucideIcon(__iconData);
// src/routes/admin.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var tabs = [
	"Imóveis",
	"Anúncios recebidos",
	"Interessados"
];
var icons = [
	BuildingComplex,
	Inbox,
	Users
];
var fields = [
	"tipo",
	"modo",
	"local",
	"preco",
	"area",
	"quartos",
	"vagas",
	"descricao",
	"foto"
];
var labels = [
	"Tipo",
	"Finalidade",
	"Bairro, distrito e província",
	"Preço (MT)",
	"Área (m²)",
	"Quartos",
	"Vagas",
	"Descrição",
	"Foto da biblioteca (/assets/…)"
];
var choices = [[
	"Casa",
	"Apartamento",
	"Terreno",
	"Comercial"
], ["Venda", "Aluguel"]];
var stages = [
	"Novo",
	"Em análise",
	"Concluído",
	"Recusado"
];
var photos = [
	"56c1e5e89418982f9e0ab844a60848f55f051a2dadd5c298cb1cc68d7ed9c8e9",
	"d49f67014ff0e47c76bda112f683cc663f7aac9a175157077f38ba2054804080",
	"2d1c909dbb61bdc6f979bb370935c5f36af6d857ba251f0aa9562f27a1b3daaf"
].map((s) => "/assets/ref-url-" + s + ".webp");
function example() {
	return [photos.map((foto, i) => ({
		id: String(i + 1),
		data: {
			foto,
			tipo: i === 1 ? "Casa" : "Apartamento",
			local: [
				"Polana Cimento A, KaMpfumo, Cidade de Maputo",
				"Matola A, Matola, Maputo",
				"Macúti, Beira, Sofala"
			][i],
			modo: i === 2 ? "Aluguel" : "Venda",
			preco: [
				85e5,
				153e5,
				32e3
			][i],
			area: [
				87,
				310,
				105
			][i],
			quartos: 2,
			vagas: 1,
			descricao: "Imóvel ilustrativo com varanda."
		}
	})), [{
		id: "4",
		data: {
			nome: "Ana Exemplo",
			email: "ana@example.test",
			pedido: "Anúncio para análise · Proprietário · 5 imóveis · 250 MT/mês · 7 dias · 150 MT · Pré-inscrição sem cobrança — Casa de 120 m² na Matola para venda."
		}
	}, {
		id: "5",
		data: {
			nome: "Leo Exemplo",
			email: "leo@example.test",
			pedido: "Interesse em 1 — Posso agendar uma visita?",
			etapa: "Em análise"
		}
	}]];
}
var label = (s) => s === "Aluguel" ? "Arrendamento" : s;
var api = () => window.arpoflow.data;
async function read(name) {
	const rows = [];
	while (rows.length < 5e3) {
		const r = await api().list(name, {
			limit: 50,
			offset: rows.length
		});
		const page = r.records ?? r.items ?? r;
		if (!Array.isArray(page)) throw Error();
		rows.push(...page);
		if (page.length < 50 || rows.length >= r.total) break;
	}
	return rows;
}
function Admin() {
	const [mode, setMode] = import_react.useState("locked"), [rows, setRows] = import_react.useState([[], []]), [tab, T] = import_react.useState(0), [q, Q] = import_react.useState(""), [filter, F] = import_react.useState(""), [edit, E] = import_react.useState(null), [busy, B] = import_react.useState(false), [msg, M] = import_react.useState(""), [err, A] = import_react.useState("");
	const modal = import_react.useRef(null), epoch = import_react.useRef(0);
	function reset() {
		epoch.current++;
		modal.current?.close();
		setMode("locked");
		setRows([[], []]);
		E(null);
		M("");
		B(false);
		change(0);
	}
	import_react.useEffect(() => {
		function hide() {
			if (mode === "live" && document.hidden) reset();
		}
		document.addEventListener("visibilitychange", hide);
		return () => document.removeEventListener("visibilitychange", hide);
	}, [mode]);
	function change(i) {
		T(i);
		Q("");
		F("");
		M("");
	}
	async function load() {
		reset();
		const key = epoch.current;
		B(true);
		try {
			const requests = await read("pedidos"), list = await read("imoveis");
			if (key === epoch.current) {
				setRows([list, requests]);
				setMode("live");
			}
		} catch {
			if (key === epoch.current) M("Não foi possível validar o acesso. Para gerenciar registros reais, abra Dados no painel do projeto ArpoFlow.");
		} finally {
			if (key === epoch.current) B(false);
		}
	}
	const demo = mode === "demo", groups = [rows[0], ...["Anúncio", "Interesse"].map((p, i) => rows[1].filter((x) => i ? /^(Interesse|Visita)/.test(x.data.pedido) : !/^(Interesse|Visita)/.test(x.data.pedido)))], state = (d) => tab ? d.etapa || "Novo" : d.modo;
	const visible = groups[tab].filter(({ data: d, id }) => (!filter || state(d) === filter) && [id, ...Object.values(d)].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
	function open(row) {
		E(row);
		A("");
		modal.current?.showModal();
	}
	async function save(form) {
		const data = tab ? {
			...edit.data,
			etapa: form.get("etapa")
		} : Object.fromEntries(fields.map((k, i) => [k, i >= 3 && i <= 6 ? Number(form.get(k)) : String(form.get(k)).trim()]));
		if (!tab) {
			if (Object.values(data).includes("") || !/^\/assets\/[\w.-]+\.(webp|png|jpe?g)$/i.test(data.foto)) {
				A("Preencha os campos e use o caminho local de uma imagem da biblioteca.");
				return;
			}
			if (demo && !photos.includes(data.foto)) {
				A("Selecione uma foto de exemplo.");
				return;
			}
		}
		if (!tab) {
			const phone = String(form.get("whatsapp") || "").trim(), extra = String(form.get("galeria") || "").trim();
			if (extra && extra.split(",").some((x) => !/^\/assets\/[\w.-]+\.(webp|png|jpe?g)$/i.test(x.trim()))) {
				A("Verifique os caminhos das fotografias adicionais.");
				return;
			}
			if (phone) data.whatsapp = phone;
			if (extra) data.galeria = extra;
		}
		const key = epoch.current;
		B(true);
		A("");
		const index = tab ? 1 : 0, name = tab ? "pedidos" : "imoveis";
		try {
			let next = rows.map((r) => r.slice());
			if (demo) {
				if (edit.id) next[index] = next[index].map((x) => x.id === edit.id ? {
					...x,
					data
				} : x);
				else next[0].unshift({
					id: String(Date.now()),
					data
				});
			} else {
				if (!tab) {
					const img = new Image();
					img.src = data.foto;
					await img.decode();
				}
				if (epoch.current !== key) return;
				const result = edit.id ? await api().update(name, edit.id, data, { expectedRevision: edit.revision }) : await api().create(name, data);
				if (!result || result.error) throw Error();
				next[index] = await read(name);
				if (!next[index].some((x) => (edit.id ? x.id === edit.id : !rows[index].some((y) => y.id === x.id)) && Object.keys(data).every((k) => data[k] === x.data[k]))) throw Error();
			}
			if (epoch.current === key) {
				setRows(next);
				modal.current?.close();
				E(null);
				change(tab);
				M(demo ? "Alteração simulada." : "Alteração confirmada.");
			}
		} catch {
			if (epoch.current === key) A("Não foi possível confirmar. Confira a foto e os registros em Dados antes de tentar novamente.");
		} finally {
			if (epoch.current === key) B(false);
		}
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "adm",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "atop",
				children: [/* @__PURE__ */ jsxs("a", {
					className: "brand",
					href: "/",
					children: [/* @__PURE__ */ jsx(House, {}), /* @__PURE__ */ jsxs("span", { children: ["Fácilcred", /* @__PURE__ */ jsx("small", { children: "Imobiliários" })] })]
				}), /* @__PURE__ */ jsxs("a", {
					href: "/",
					children: ["Ver site ", /* @__PURE__ */ jsx(ArrowUpRight, {})]
				})]
			}),
			mode === "locked" ? /* @__PURE__ */ jsxs("div", {
				className: "gate",
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx(LockKeyhole, {}),
					/* @__PURE__ */ jsx("h1", {
						id: "access",
						children: "Área administrativa"
					}),
					/* @__PURE__ */ jsx("p", { children: "Gerencie imóveis, analise anúncios e acompanhe interessados com uma sessão autorizada." }),
					/* @__PURE__ */ jsx("button", {
						className: "primary",
						disabled: busy,
						onClick: load,
						children: busy ? "Verificando…" : "Verificar acesso administrativo"
					}),
					/* @__PURE__ */ jsxs("button", {
						disabled: busy,
						id: "demo",
						onClick: () => {
							setRows(example());
							setMode("demo");
							M("");
						},
						children: ["Explorar demonstração ", /* @__PURE__ */ jsx(ChevronRight, {})]
					}),
					/* @__PURE__ */ jsx("p", {
						role: "status",
						children: msg
					})
				] }), /* @__PURE__ */ jsx(Photo, {
					alt: "",
					src: photos[1]
				})]
			}) : /* @__PURE__ */ jsxs("div", {
				className: "desk",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "aline",
						children: [
							/* @__PURE__ */ jsx("h1", { children: "Painel administrativo" }),
							!demo && /* @__PURE__ */ jsx("button", {
								"aria-label": "Atualizar",
								onClick: load,
								children: /* @__PURE__ */ jsx(RefreshCw, {})
							}),
							/* @__PURE__ */ jsxs("button", {
								onClick: reset,
								children: [/* @__PURE__ */ jsx(LogOut, {}), " Fechar painel"]
							})
						]
					}),
					demo && /* @__PURE__ */ jsx("p", {
						className: "demo",
						children: "Demonstração · Dados fictícios. As alterações são descartadas ao sair."
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "rowtools",
						children: [/* @__PURE__ */ jsxs("button", {
							onClick: () => {
								change(1);
								Q("Denúncia em");
							},
							children: [
								"Denúncias (",
								rows[1].filter((x) => x.data.pedido.startsWith("Denúncia em")).length,
								")"
							]
						}), /* @__PURE__ */ jsx("button", {
							onClick: () => {
								change(2);
								Q("Visita em");
							},
							children: "Pedidos de visita"
						})]
					}),
					!demo && /* @__PURE__ */ jsx("p", { children: "Consulte propostas privadas e reservas na secção Dados do projecto. Após revisão, registe o imóvel no catálogo com as fotos autorizadas da biblioteca." }),
					/* @__PURE__ */ jsx("div", {
						className: "stats",
						children: tabs.map((t, i) => {
							const Icon = icons[i];
							return /* @__PURE__ */ jsxs("button", {
								id: "tab" + i,
								"aria-pressed": i === tab,
								onClick: () => change(i),
								children: [
									/* @__PURE__ */ jsx(Icon, {}),
									t,
									/* @__PURE__ */ jsx("b", { children: groups[i].length })
								]
							}, t);
						})
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "box",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "aline",
								children: [/* @__PURE__ */ jsx("h2", {
									id: "section-title",
									children: tabs[tab]
								}), !tab && /* @__PURE__ */ jsxs("button", {
									id: "new",
									className: "primary",
									onClick: () => open({ data: {} }),
									children: [/* @__PURE__ */ jsx(Plus, {}), "Novo imóvel"]
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "tools",
								children: [/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx(Search, {}), /* @__PURE__ */ jsx("input", {
									type: "search",
									placeholder: tab ? "Buscar nome ou mensagem" : "Buscar imóvel ou código",
									"aria-label": "Buscar",
									value: q,
									onChange: (e) => Q(e.target.value)
								})] }), /* @__PURE__ */ jsxs("select", {
									"aria-label": "Filtrar",
									value: filter,
									onChange: (e) => F(e.target.value),
									children: [/* @__PURE__ */ jsx("option", {
										value: "",
										children: tab ? "Todas as etapas" : "Todas as finalidades"
									}), (tab ? stages : choices[1]).map((s) => /* @__PURE__ */ jsx("option", {
										value: s,
										children: label(s)
									}, s))]
								})]
							}),
							tab === 1 && /* @__PURE__ */ jsxs("p", { children: [
								"Pré-inscrições sem cobrança · ",
								visible.filter((r) => r.data.pedido.includes("Pré-inscrição sem cobrança")).length,
								" na lista. Pesquise pelo plano ou duração do destaque."
							] }),
							/* @__PURE__ */ jsx("p", {
								role: "status",
								children: msg
							}),
							visible.map((row) => {
								const d = row.data;
								return /* @__PURE__ */ jsxs("button", {
									className: "entry",
									onClick: () => open(row),
									children: [
										!tab && d.foto.startsWith("/assets/") && /* @__PURE__ */ jsx(Photo, {
											src: d.foto,
											alt: ""
										}),
										/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("strong", { children: tab ? d.nome : d.local }), tab ? d.pedido : d.tipo + " · " + d.area + " m²"] }),
										!tab && /* @__PURE__ */ jsxs("strong", { children: [d.preco.toLocaleString("pt-MZ"), " MT"] }),
										/* @__PURE__ */ jsx("small", { children: label(state(d)) }),
										/* @__PURE__ */ jsx(ChevronRight, {})
									]
								}, row.id);
							}),
							!visible.length && /* @__PURE__ */ jsx("p", { children: "Nenhum registro encontrado." })
						]
					})
				]
			}),
			/* @__PURE__ */ jsx("dialog", {
				ref: modal,
				"aria-labelledby": "edit-title",
				onCancel: (e) => {
					if (busy) e.preventDefault();
				},
				children: edit && /* @__PURE__ */ jsxs("form", {
					onSubmit: (e) => {
						e.preventDefault();
						save(new FormData(e.currentTarget));
					},
					children: [
						/* @__PURE__ */ jsx("button", {
							className: "close",
							type: "button",
							disabled: busy,
							"aria-label": "Fechar",
							onClick: () => modal.current?.close(),
							children: /* @__PURE__ */ jsx(X, {})
						}),
						/* @__PURE__ */ jsx("h2", {
							id: "edit-title",
							children: tab ? edit.data.nome : edit.id ? "Editar imóvel" : "Novo imóvel"
						}),
						tab ? /* @__PURE__ */ jsxs(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ jsx("p", { children: edit.data.email }),
							/* @__PURE__ */ jsx("p", { children: edit.data.pedido }),
							/* @__PURE__ */ jsxs("label", { children: ["Etapa", /* @__PURE__ */ jsx("select", {
								name: "etapa",
								defaultValue: state(edit.data),
								children: stages.map((s) => /* @__PURE__ */ jsx("option", { children: s }, s))
							})] })
						] }) : /* @__PURE__ */ jsxs(import_jsx_runtime.Fragment, { children: [
							edit.id && /* @__PURE__ */ jsxs("p", { children: ["Código ", edit.id] }),
							/* @__PURE__ */ jsx("div", {
								className: "fields",
								children: fields.map((k, i) => /* @__PURE__ */ jsxs("label", { children: [demo && i === 8 ? "Foto ilustrativa" : labels[i], i < 2 ? /* @__PURE__ */ jsx("select", {
									name: k,
									defaultValue: edit.data[k],
									children: choices[i].map((s) => /* @__PURE__ */ jsx("option", {
										value: s,
										children: label(s)
									}, s))
								}) : i === 7 ? /* @__PURE__ */ jsx("textarea", {
									name: k,
									required: true,
									defaultValue: edit.data[k]
								}) : demo && i === 8 ? /* @__PURE__ */ jsx("select", {
									name: k,
									defaultValue: edit.data[k],
									children: photos.map((p, n) => /* @__PURE__ */ jsxs("option", {
										value: p,
										children: ["Foto ", n + 1]
									}, p))
								}) : /* @__PURE__ */ jsx("input", {
									name: k,
									required: true,
									type: i >= 3 && i <= 6 ? "number" : "text",
									min: i <= 4 ? .01 : 0,
									step: i <= 4 ? .01 : 1,
									defaultValue: edit.data[k]
								})] }, k))
							}),
							/* @__PURE__ */ jsxs("label", { children: ["WhatsApp público autorizado (+258)", /* @__PURE__ */ jsx("input", {
								name: "whatsapp",
								pattern: "8[0-9]{8}",
								placeholder: "9 dígitos",
								defaultValue: edit.data.whatsapp
							})] }),
							/* @__PURE__ */ jsxs("label", { children: ["Fotos adicionais da biblioteca separadas por vírgula", /* @__PURE__ */ jsx("input", {
								name: "galeria",
								defaultValue: edit.data.galeria
							})] }),
							/* @__PURE__ */ jsx("p", { children: "Confirme a autorização, a disponibilidade e possíveis duplicados antes de publicar." })
						] }),
						/* @__PURE__ */ jsx("p", {
							role: "alert",
							children: err
						}),
						/* @__PURE__ */ jsx("button", {
							disabled: busy,
							className: "primary",
							children: busy ? "Salvando…" : demo ? "Simular alteração" : tab ? "Salvar etapa" : "Salvar no catálogo"
						})
					]
				}, edit.id || "new")
			})
		]
	});
}
export { Admin as component };
