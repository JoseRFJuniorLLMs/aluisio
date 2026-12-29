// \0rolldown/runtime.js
var e = Object.create, t = Object.defineProperty, n = Object.getOwnPropertyDescriptor, r = Object.getOwnPropertyNames, i = Object.getPrototypeOf, a = Object.prototype.hasOwnProperty, o = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), s = (e, i, o, s) => {
	if (i && typeof i == "object" || typeof i == "function") for (let c of r(i)) !a.call(e, c) && c !== o && (s = n(i, c), t(e, c, {
		get: s && s.get && !s.configurable ? s.get : () => i[c],
		enumerable: !s || s.enumerable
	}));
	return e;
}, c = (n, r, o) => (o = n == null ? {} : e(i(n)), s(r || !n || !n.__esModule || !a.call(n, "default") ? t(o, "default", {
	value: n,
	enumerable: !0
}) : o, n)), l = /* @__PURE__ */ o(((e, t) => {
	function n(e, t) {
		typeof t == "boolean" && (t = { forever: t }), this._originalTimeouts = JSON.parse(JSON.stringify(e)), this._timeouts = e, this._options = t || {}, this._maxRetryTime = t && t.maxRetryTime || 1e400, this._fn = null, this._errors = [], this._attempts = 1, this._operationTimeout = null, this._operationTimeoutCb = null, this._timeout = null, this._operationStart = null, this._timer = null, this._options.forever && (this._cachedTimeouts = this._timeouts.slice(0));
	}
	t.exports = n, n.prototype.reset = function() {
		this._attempts = 1, this._timeouts = this._originalTimeouts.slice(0);
	}, n.prototype.stop = function() {
		this._timeout && clearTimeout(this._timeout), this._timer && clearTimeout(this._timer), this._timeouts = [], this._cachedTimeouts = null;
	}, n.prototype.retry = function(e) {
		if (this._timeout && clearTimeout(this._timeout), !e) return !1;
		var t = (/* @__PURE__ */ new Date()).getTime();
		if (e && t - this._operationStart >= this._maxRetryTime) return this._errors.push(e), this._errors.unshift(/* @__PURE__ */ Error("RetryOperation timeout occurred")), !1;
		this._errors.push(e);
		var n = this._timeouts.shift();
		if (n === void 0) {
			if (this._cachedTimeouts) this._errors.splice(0, this._errors.length - 1), n = this._cachedTimeouts.slice(-1);
			else return !1;
		}
		var r = this;
		return this._timer = setTimeout(function() {
			r._attempts++, r._operationTimeoutCb && (r._timeout = setTimeout(function() {
				r._operationTimeoutCb(r._attempts);
			}, r._operationTimeout), r._options.unref && r._timeout.unref()), r._fn(r._attempts);
		}, n), this._options.unref && this._timer.unref(), !0;
	}, n.prototype.attempt = function(e, t) {
		this._fn = e, t && (t.timeout && (this._operationTimeout = t.timeout), t.cb && (this._operationTimeoutCb = t.cb));
		var n = this;
		this._operationTimeoutCb && (this._timeout = setTimeout(function() {
			n._operationTimeoutCb();
		}, n._operationTimeout)), this._operationStart = (/* @__PURE__ */ new Date()).getTime(), this._fn(this._attempts);
	}, n.prototype.try = function(e) {
		console.log("Using RetryOperation.try() is deprecated"), this.attempt(e);
	}, n.prototype.start = function(e) {
		console.log("Using RetryOperation.start() is deprecated"), this.attempt(e);
	}, n.prototype.start = n.prototype.try, n.prototype.errors = function() {
		return this._errors;
	}, n.prototype.attempts = function() {
		return this._attempts;
	}, n.prototype.mainError = function() {
		if (this._errors.length === 0) return null;
		for (var e = {}, t = null, n = 0, r = 0; r < this._errors.length; r++) {
			var i = this._errors[r], a = i.message, o = (e[a] || 0) + 1;
			e[a] = o, o >= n && (t = i, n = o);
		}
		return t;
	};
})), u = /* @__PURE__ */ o(((e) => {
	var t = l();
	e.operation = function(n) {
		return new t(e.timeouts(n), {
			forever: n && (n.forever || n.retries === 1e400),
			unref: n && n.unref,
			maxRetryTime: n && n.maxRetryTime
		});
	}, e.timeouts = function(e) {
		if (e instanceof Array) return [].concat(e);
		var t = {
			retries: 10,
			factor: 2,
			minTimeout: 1e3,
			maxTimeout: 1e400,
			randomize: !1
		};
		for (var n in e) t[n] = e[n];
		if (t.minTimeout > t.maxTimeout) throw Error("minTimeout is greater than maxTimeout");
		for (var r = [], i = 0; i < t.retries; i++) r.push(this.createTimeout(i, t));
		return e && e.forever && !r.length && r.push(this.createTimeout(i, t)), r.sort(function(e, t) {
			return e - t;
		}), r;
	}, e.createTimeout = function(e, t) {
		var n = t.randomize ? Math.random() + 1 : 1, r = Math.round(n * Math.max(t.minTimeout, 1) * t.factor ** +e);
		return r = Math.min(r, t.maxTimeout);
	}, e.wrap = function(t, n, r) {
		if (n instanceof Array && (r = n, n = null), !r) for (var i in r = [], t) typeof t[i] == "function" && r.push(i);
		for (var a = 0; a < r.length; a++) {
			var o = r[a], s = t[o];
			t[o] = function(r) {
				var i = e.operation(n), a = Array.prototype.slice.call(arguments, 1), o = a.pop();
				a.push(function(e) {
					i.retry(e) || (e && (arguments[0] = i.mainError()), o.apply(this, arguments));
				}), i.attempt(function() {
					r.apply(t, a);
				});
			}.bind(t, s), t[o].options = n;
		}
	};
})), d = /* @__PURE__ */ o(((e, t) => {
	t.exports = u();
})), f = /* @__PURE__ */ c((/* @__PURE__ */ o(((e, t) => {
	var n = d(), r = [
		"Failed to fetch",
		"NetworkError when attempting to fetch resource.",
		"The Internet connection appears to be offline.",
		"Network request failed"
	], i = class extends Error {
		constructor(e) {
			super(), e instanceof Error ? (this.originalError = e, {message: e} = e) : (this.originalError = Error(e), this.originalError.stack = this.stack), this.name = "AbortError", this.message = e;
		}
	}, a = (e, t, n) => {
		let r = n.retries - (t - 1);
		return e.attemptNumber = t, e.retriesLeft = r, e;
	}, o = (e) => r.includes(e), s = (e, t) => new Promise((r, s) => {
		t = {
			onFailedAttempt: () => {},
			retries: 10,
			...t
		};
		let c = n.operation(t);
		c.attempt(async (n) => {
			try {
				r(await e(n));
			} catch (e) {
				if (!(e instanceof Error)) {
					s(/* @__PURE__ */ TypeError(`Non-error was thrown: "${e}". You should only throw errors.`));
					return;
				}
				if (e instanceof i) c.stop(), s(e.originalError);
				else if (e instanceof TypeError && !o(e.message)) c.stop(), s(e);
				else {
					a(e, n, t);
					try {
						await t.onFailedAttempt(e);
					} catch (e) {
						s(e);
						return;
					}
					c.retry(e) || s(c.mainError());
				}
			}
		});
	});
	t.exports = s, t.exports.default = s, t.exports.AbortError = i;
})))(), 1), p = void 0, m = void 0;
function h(e, t, n, r) {
	if (!e?.baseUrl) {
		let e = {
			geminiUrl: p,
			vertexUrl: m
		};
		return t ? e.vertexUrl ?? n : e.geminiUrl ?? r;
	}
	return e.baseUrl;
}
function g(e) {
	if (!e) return "";
	try {
		return JSON.stringify(e);
	} catch {
		return String(e);
	}
}
function _(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
var v = class extends Error {
	constructor(e) {
		super(e), this.name = this.constructor.name, Object.setPrototypeOf(this, new.target.prototype);
	}
}, y = class e extends v {
	constructor(t, n, r, i) {
		super(e.makeMessage(t, n, r)), this.status = t, this.headers = i, this.error = n, this.statusCode = t, this.body = g(n), this.contentType = i?.get("content-type") || "", this.rawResponse = void 0, this.cause = void 0, this.name = this.constructor.name, Object.setPrototypeOf(this, new.target.prototype);
	}
	static makeMessage(e, t, n) {
		let r = t && _(t) && typeof t.message == "string" ? t.message : void 0, i = g(t), a = r ?? n ?? (i || "An error occurred");
		return `${e ? `${e} ` : ""}${a}`;
	}
	static generate(t, n, r, i) {
		return !t || !i ? new b({
			message: r,
			cause: n instanceof Error ? n : void 0
		}) : new e(t, n, r, i);
	}
}, b = class extends y {
	constructor({ message: e, cause: t }) {
		super(void 0, void 0, e || "Connection error.", void 0), this.cause = t;
	}
}, x = class extends b {
	constructor(e = {}) {
		super({ message: e.message ?? "WebSocket connection error." }), this.closeCode = e.closeCode, this.httpStatus = e.httpStatus, this.serverCode = e.serverCode;
	}
}, S = class extends b {
	constructor(e = {}) {
		super({ message: e.message ?? "WebRTC connection error." }), this.closeCode = e.closeCode, this.httpStatus = e.httpStatus, this.serverCode = e.serverCode;
	}
};
function C(e, t) {
	var n = {};
	for (var r in e) Object.prototype.hasOwnProperty.call(e, r) && t.indexOf(r) < 0 && (n[r] = e[r]);
	if (e != null && typeof Object.getOwnPropertySymbols == "function") for (var i = 0, r = Object.getOwnPropertySymbols(e); i < r.length; i++) t.indexOf(r[i]) < 0 && Object.prototype.propertyIsEnumerable.call(e, r[i]) && (n[r[i]] = e[r[i]]);
	return n;
}
function w(e) {
	var t = typeof Symbol == "function" && Symbol.iterator, n = t && e[t], r = 0;
	if (n) return n.call(e);
	if (e && typeof e.length == "number") return { next: function() {
		return e && r >= e.length && (e = void 0), {
			value: e && e[r++],
			done: !e
		};
	} };
	throw TypeError(t ? "Object is not iterable." : "Symbol.iterator is not defined.");
}
function T(e) {
	return this instanceof T ? (this.v = e, this) : new T(e);
}
function E(e, t, n) {
	if (!Symbol.asyncIterator) throw TypeError("Symbol.asyncIterator is not defined.");
	var r = n.apply(e, t || []), i, a = [];
	return i = Object.create((typeof AsyncIterator == "function" ? AsyncIterator : Object).prototype), o("next"), o("throw"), o("return", function(e) {
		return function(t) {
			return Promise.resolve(t).then(e, u);
		};
	}), i[Symbol.asyncIterator] = function() {
		return this;
	}, i;
	function o(e, t) {
		r[e] && (i[e] = function(t) {
			return new Promise(function(n, r) {
				a.push([
					e,
					t,
					n,
					r
				]) > 1 || s(e, t);
			});
		}, t && (i[e] = t(i[e])));
	}
	function s(e, t) {
		try {
			c(r[e](t));
		} catch (e) {
			d(a[0][3], e);
		}
	}
	function c(e) {
		e.value instanceof T ? Promise.resolve(e.value.v).then(l, u) : d(a[0][2], e);
	}
	function l(e) {
		s("next", e);
	}
	function u(e) {
		s("throw", e);
	}
	function d(e, t) {
		e(t), a.shift(), a.length && s(a[0][0], a[0][1]);
	}
}
function D(e) {
	if (!Symbol.asyncIterator) throw TypeError("Symbol.asyncIterator is not defined.");
	var t = e[Symbol.asyncIterator], n;
	return t ? t.call(e) : (e = typeof w == "function" ? w(e) : e[Symbol.iterator](), n = {}, r("next"), r("throw"), r("return"), n[Symbol.asyncIterator] = function() {
		return this;
	}, n);
	function r(t) {
		n[t] = e[t] && function(n) {
			return new Promise(function(r, i) {
				n = e[t](n), function(e, t, n, r) {
					Promise.resolve(r).then(function(t) {
						e({
							value: t,
							done: n
						});
					}, t);
				}(r, i, n.done, n.value);
			});
		};
	}
}
var ee = "GoogleGenAI.interactions: Live Interactions usage (interactions.connect and interactions.authTokens) is experimental and may change in future versions.", te = !1;
function O() {
	te || (te = !0, console.warn(ee));
}
var k = 3e4, A = class extends Error {
	constructor(e) {
		super(e), Object.setPrototypeOf(this, new.target.prototype);
	}
};
function ne(e) {
	let t = typeof e == "number" || typeof e == "string" ? String(e) : "";
	return /^[a-zA-Z0-9_.-]{1,64}$/.test(t) ? t : void 0;
}
function re(e) {
	return typeof e == "number" && Number.isInteger(e) && e >= 100 && e <= 599 ? e : void 0;
}
function ie(e) {
	let t = re(e.httpStatus) ?? re(e.statusCode) ?? re(e.status);
	if (t !== void 0) return t;
	if (ce(e.response)) {
		let t = e.response, n = re(t.statusCode) ?? re(t.status);
		if (n !== void 0) return n;
	}
	if (typeof e.message == "string") {
		let t = /^Unexpected server response: (\d{3})$/.exec(e.message.trim());
		if (t) return re(Number(t[1]));
	}
}
function ae(e) {
	if (!ce(e)) return;
	let t = ie(e);
	if (t !== void 0) return t;
	let n = e.error;
	if (ce(n)) return ie(n);
}
var oe = class {
	constructor() {
		this.values = [], this.readers = [], this.ended = !1;
	}
	push(e) {
		if (this.ended || this.failure) return;
		let t = this.readers.shift();
		t ? t.resolve({
			done: !1,
			value: e
		}) : this.values.push(e);
	}
	end(e = !1) {
		if (!this.failure && (e && (this.values.length = 0), !this.ended)) {
			this.ended = !0;
			for (let e of this.readers.splice(0)) e.resolve({
				done: !0,
				value: void 0
			});
		}
	}
	fail(e) {
		if (!(this.ended || this.failure)) {
			this.failure = e;
			for (let t of this.readers.splice(0)) t.reject(e);
		}
	}
	next() {
		let e = this.values.shift();
		return e === void 0 ? this.failure ? Promise.reject(this.failure) : this.ended ? Promise.resolve({
			done: !0,
			value: void 0
		}) : new Promise((e, t) => {
			this.readers.push({
				resolve: e,
				reject: t
			});
		}) : Promise.resolve({
			done: !1,
			value: e
		});
	}
};
function se(e) {
	return typeof e == "string" ? e : e instanceof ArrayBuffer ? new TextDecoder().decode(new Uint8Array(e)) : ArrayBuffer.isView(e) ? new TextDecoder().decode(new Uint8Array(e.buffer, e.byteOffset, e.byteLength)) : null;
}
function ce(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
var le = "interaction.requires_reconnection";
function ue(e) {
	return e === "interaction.completed" || e === "interaction.canceled" || e === "interaction.cancelled";
}
function de(e) {
	let t = [];
	return e.forEach((e, n) => t.push([n, e])), t;
}
function fe(e, t, n) {
	pe(e, t), e[t] = n;
}
function pe(e, t) {
	for (let n of Object.keys(e)) n.toLowerCase() === t.toLowerCase() && delete e[n];
}
function me(e, t, n) {
	if (!t) throw new A("A non-empty interaction ID is required to connect.");
	let r = n?.timeout_ms ?? n?.timeout ?? e.getTimeout?.call(e) ?? k;
	if (!Number.isFinite(r) || r <= 0) throw RangeError("timeout_ms must be positive and finite.");
	let i, a = n?.headers ?? n?.fetch_options?.headers ?? n?.fetchOptions?.headers;
	if (a) {
		if (i = {}, a instanceof Headers) for (let [e, t] of Array.from(a.entries())) i[e] = t;
		else if (Array.isArray(a)) for (let [e, t] of a) i[e] = t;
		else for (let e of Object.keys(a)) i[e] = a[e];
	}
	return {
		timeout: r,
		extraHeaders: i
	};
}
function he(e, t, n) {
	if (e.isVertexAI()) throw new A("Live Interactions is currently Gemini API only.");
	let r = e.getWebsocketBaseUrl?.call(e);
	if (!r) throw new A("WebSocket base URL is required.");
	let i = new URL(r), a = t ?? e.getApiVersion();
	return i.pathname = `${i.pathname.replace(/\/+$/g, "")}/${a}/interactions/live`, n !== void 0 && i.searchParams.set("auth_token", n), i.toString();
}
async function ge(e, t, n, r) {
	let i = Object.assign(Object.assign({}, r), e.getDefaultHeaders?.call(e)), a = e.getApiKey?.call(e);
	if (a) fe(i, "x-goog-api-key", a);
	else for (let [n, r] of de(await e.getAuthHeaders(t))) fe(i, n, r);
	for (let t of [e.getHeaders?.call(e), n]) for (let [e, n] of Object.entries(t ?? {})) fe(i, e, n);
	return a?.startsWith("auth_tokens/") && (pe(i, "authorization"), fe(i, "x-goog-api-key", a)), i;
}
async function _e(e, t, n, r, i) {
	let a = await ge(e, t, n, { "api-revision": i });
	return r !== void 0 && (pe(a, "authorization"), pe(a, "x-goog-api-key")), a;
}
var ve = class {
	constructor(e) {
		this.queue = new oe(), this.detached = !1, this.terminal = !1, this.reconnectionRequested = !1, this.receiving = !1, O(), this.id = e;
	}
	attach(e) {
		this.socket = e;
	}
	closeSocket() {
		let e = this.socket;
		this.socket = void 0;
		try {
			e?.close();
		} catch {}
	}
	finishTerminal() {
		this.markTerminal(), this.closeSocket();
	}
	async finishClientCancel() {
		let e = this.socket;
		this.markTerminal(), e?.flush ? (this.pendingClose = e.flush().finally(() => this.closeSocket()), await this.pendingClose) : this.closeSocket();
	}
	handleMessage(e) {
		if (this.detached || this.terminal || this.connectionError) return;
		let t = this.decodeFrameEvents(e);
		if (t) for (let e of t) {
			if (!ce(e) || typeof e.event_type != "string") {
				this.failProtocol("Live interaction server events must have an event_type.");
				return;
			}
			let t = e.event_type;
			if (t === le && (this.reconnectionRequested = !0), this.queue.push(e), ue(t)) {
				this.finishTerminal();
				return;
			}
		}
	}
	markTerminal() {
		this.terminal = !0, this.queue.end();
	}
	decodeFrameEvents(e) {
		let t = se(e), n;
		if (t === null) return this.failProtocol("Live interaction server frames must contain UTF-8 JSON text."), null;
		try {
			n = JSON.parse(t);
		} catch {
			return this.failProtocol("Live interaction server frames must contain valid JSON."), null;
		}
		return ce(n) && Array.isArray(n.events) ? n.events : [n];
	}
	newConnectionError(e) {
		return new x(e);
	}
	failProtocol(e) {
		let t = this.newConnectionError({ message: e });
		this.connectionError = t, this.queue.fail(t), this.detach();
	}
	handleTransportError() {
		this.detached || this.terminal || this.connectionError || (this.connectionError = this.newConnectionError({
			message: "The live interaction connection closed with code 1006.",
			closeCode: 1006
		}), this.queue.fail(this.connectionError), this.closeSocket());
	}
	isNormalReconnectionClose(e) {
		return e === 1e3;
	}
	handleClose(e = 1006) {
		this.detached || this.terminal ? this.queue.end() : this.reconnectionRequested && this.isNormalReconnectionClose(e) && !this.connectionError ? this.markTerminal() : this.connectionError || (this.connectionError = this.newConnectionError({
			message: `The live interaction connection closed with code ${e}.`,
			closeCode: e
		}), this.queue.fail(this.connectionError)), this.closeSocket();
	}
	ensureWritable() {
		if (this.connectionError) throw this.connectionError;
		if (this.terminal) throw Error("This live interaction is already terminal.");
		if (this.detached) throw Error("This live interaction is detached.");
		if (!this.socket) throw Error("This live interaction is not connected.");
		return this.socket;
	}
	sendEvent(e) {
		let t = this.ensureWritable(), n = JSON.stringify(e);
		try {
			t.send(n);
		} catch (e) {
			throw e instanceof RangeError || e instanceof A ? e : (this.connectionError ??= this.newConnectionError({
				message: "The live interaction connection closed with code 1006.",
				closeCode: 1006
			}), this.queue.fail(this.connectionError), this.detach(), this.connectionError);
		}
	}
	sendInitial(e) {
		this.sendEvent(e);
	}
	async send(e) {
		if (typeof e == "string") {
			this.sendEvent({
				event_type: "input",
				content: [{
					type: "text",
					text: e
				}]
			});
			return;
		}
		if (Array.isArray(e)) {
			if (!e.length) throw new A("Empty client event batch.");
			let t = e.map((e) => Se(e));
			this.sendEvent({ events: t }), t.some((e) => e.event_type === "interaction.cancel") && await this.finishClientCancel();
			return;
		}
		let t = Se(e);
		t.event_type === "interaction.cancel" && !this.connectionError && this.terminal ? await this.pendingClose : (this.sendEvent(t), t.event_type === "interaction.cancel" && await this.finishClientCancel());
	}
	receive() {
		return E(this, arguments, function* () {
			for (;;) {
				if (this.receiving) throw new A("Only one receive iterator may be active at a time.");
				this.receiving = !0;
				let e;
				try {
					e = yield T(this.queue.next());
				} finally {
					this.receiving = !1;
				}
				if (e.done) return yield T(void 0);
				yield yield T(e.value);
			}
		});
	}
	async complete() {
		if (this.connectionError) throw this.connectionError;
		this.terminal || this.sendEvent({ event_type: "interaction.complete" });
	}
	async cancel() {
		await this.send({ event_type: "interaction.cancel" });
	}
	detach() {
		var e;
		if (this.detached) return;
		let t = !this.terminal && !this.connectionError;
		if (this.detached = !0, this.queue.end(!0), t) try {
			(e = this.socket) == null || e.send(JSON.stringify({ event_type: "interaction.disconnect" }));
		} catch {}
		this.closeSocket();
	}
}, ye = Symbol.asyncDispose;
ye && (ve.prototype[ye] = async function() {
	this.detach();
});
var be = class extends ve {
	constructor(e) {
		super(e);
	}
};
async function xe(e, t, n, r = {}, i, a) {
	O();
	let { timeout: o, extraHeaders: s } = me(e, n, i);
	if (!t) throw new A("Live Interactions WebSocket support requires a platform WebSocket factory.");
	let c = e.getApiKey?.call(e), l = c?.startsWith("auth_tokens/") ? c : void 0, u = t.supportsHeaders === !1;
	if (u) {
		if (l === void 0) throw new A("Browser WebSocket connections cannot send authentication headers; pass an auth token as apiKey to the GoogleGenAI client.");
		if (s && Object.keys(s).length > 0) throw new A("Browser WebSocket connections cannot send extra_headers.");
	}
	let d = u ? l : void 0, f = he(e, r.api_version, d), p;
	try {
		p = await _e(e, f, s, d, a);
	} catch (e) {
		throw new x({
			message: "Live authentication setup failed.",
			httpStatus: ae(e)
		});
	}
	let m = new be(n);
	await new Promise((e, n) => {
		let r = !1, i = !1, a, s = () => {
			a !== void 0 && clearTimeout(a);
		}, c = (e = { closeCode: 1006 }) => {
			r || i || (i = !0, s(), n(new x({
				message: "WebSocket upgrade failed.",
				closeCode: e.closeCode,
				httpStatus: e.httpStatus
			})), m.detach());
		}, l = t.create(f, p, {
			onopen: () => {
				i || (r = !0, i = !0, s(), e());
			},
			onerror: (e) => {
				if (r) m.handleTransportError();
				else {
					let t = ae(e);
					c(t === void 0 ? { closeCode: 1006 } : { httpStatus: t });
				}
			},
			onmessage: (e) => m.handleMessage(e?.data),
			onclose: (e) => {
				let t = typeof e?.code == "number" ? e.code : 1006;
				r || c({ closeCode: t }), m.handleClose(t);
			}
		});
		m.attach(l);
		try {
			a = setTimeout(() => {
				c({ closeCode: 1006 });
				try {
					l.close();
				} catch {}
			}, o), l.connect();
			let e = l.ws;
			e?.binaryType === "blob" && (e.binaryType = "arraybuffer");
		} catch (e) {
			let t = ae(e);
			c(t === void 0 ? { closeCode: 1006 } : { httpStatus: t });
		}
	});
	try {
		return m.sendInitial({
			event_type: "interaction.connect",
			id: n
		}), m;
	} catch (e) {
		throw m.detach(), e instanceof b ? e : new x({ message: "Failed to send live setup." });
	}
}
function Se(e) {
	if (!ce(e)) throw new A("Live client events must be JSON objects.");
	return e;
}
var Ce = "events", we = 65536;
function Te(e) {
	return !!e && (e.readyState === "open" || e.readyState === void 0);
}
async function Ee(e) {
	if (!Te(e)) return;
	let t = Date.now() + 500;
	for (; Number(e.bufferedAmount) > 0 && Te(e) && Date.now() < t;) await new Promise((e) => setTimeout(e, 10));
	Te(e) && await new Promise((e) => setTimeout(e, 50));
}
var et = class extends ve {
	constructor(e, t) {
		super(e), this.transport = t;
	}
	newConnectionError(e) {
		return new S(e);
	}
	isNormalReconnectionClose(e) {
		return e === 1e3 || e === 1006;
	}
};
function tt(e, t, n) {
	if (e.isVertexAI()) throw new A("Live Interactions WebRTC support is currently Gemini API only.");
	let r = e.getBaseUrl();
	if (!r) throw new A("Base URL must be set.");
	let i = new URL(r), a = (n ?? e.getApiVersion()).replace(/^\/+|\/+$/g, "");
	return i.pathname = `${i.pathname.replace(/\/+$/g, "")}/${a}/interactions/${encodeURIComponent(t)}:webrtc`.replace(/\/{2,}/g, "/"), i.hash = "", i.toString();
}
async function nt(e, t, n) {
	let r = await ge(e, t, n);
	return fe(r, "content-type", "application/json"), r;
}
function rt() {
	let e = globalThis;
	if (typeof e.RTCPeerConnection == "function") {
		let t = e.RTCPeerConnection;
		return (e) => new t(e);
	}
}
var it = class {
	get peerConnection() {
		return this._peerConnection;
	}
	get dataChannel() {
		return this._dataChannel;
	}
	constructor(e = {}) {
		this._remoteTracks = [], this._audioEnabled = !0, this._videoEnabled = !0, this._audioMuteExplicitlySet = !1, this._videoMuteExplicitlySet = !1, this.audioSenders = [], this.videoSenders = [], this.connectGeneration = 0, O(), this._mediaStream = e.mediaStream ?? null, this._videoElement = e.videoElement ?? null, this._audioElement = e.audioElement ?? null, this._audioEnabled = this.computeInitialEnabled("audio"), this._videoEnabled = this.computeInitialEnabled("video"), this.onPeerConnectionCallback = e.onPeerConnection, this.rtcConfiguration = e.rtcConfiguration, this.peerConnectionFactory = e.peerConnectionFactory;
	}
	computeInitialEnabled(e) {
		if (!this._mediaStream) return !1;
		let t = e === "audio" && typeof this._mediaStream.getAudioTracks == "function" ? this._mediaStream.getAudioTracks() : e === "video" && typeof this._mediaStream.getVideoTracks == "function" ? this._mediaStream.getVideoTracks() : this._mediaStream.getTracks().filter((t) => t.kind === e);
		return t.length > 0 && t.some((e) => e.enabled !== !1);
	}
	get localMediaStream() {
		return this._mediaStream;
	}
	get remoteMediaStream() {
		return this._remoteMediaStream;
	}
	isAudioEnabled() {
		return this._audioEnabled;
	}
	isVideoEnabled() {
		return this._videoEnabled;
	}
	setVideoElement(e) {
		let t = e;
		this._videoElement && this._videoElement !== t && (this._videoElement.srcObject = null), this._videoElement = t, this.syncMediaElements();
	}
	getVideoElement() {
		return this._videoElement;
	}
	setAudioElement(e) {
		let t = e;
		this._audioElement && this._audioElement !== t && (this._audioElement.srcObject = null), this._audioElement = t, this.syncMediaElements();
	}
	getAudioElement() {
		return this._audioElement;
	}
	createStreamFromTracks(e) {
		let t = globalThis;
		if (typeof t.MediaStream == "function") return new t.MediaStream(e);
		let n = [...e];
		return {
			getTracks: () => [...n],
			getAudioTracks: () => n.filter((e) => e.kind === "audio"),
			getVideoTracks: () => n.filter((e) => e.kind === "video"),
			addTrack: (e) => {
				n.includes(e) || n.push(e);
			}
		};
	}
	ensureStreamWithTracks(e, t) {
		if (e && typeof e.addTrack == "function") {
			let n = e.getTracks();
			for (let r of t) n.includes(r) || e.addTrack(r);
			return e;
		}
		return this.createStreamFromTracks(t);
	}
	playMediaElement(e) {
		try {
			let t = e.play?.call(e);
			t != null && typeof t.catch == "function" && t.catch(() => {});
		} catch {}
	}
	syncMediaElements() {
		if (this._remoteTracks.length === 0) this._videoElement && this._remoteMediaStream && !this._audioElement && this._videoElement.srcObject !== this._remoteMediaStream && (this._videoElement.srcObject = this._remoteMediaStream, this.playMediaElement(this._videoElement));
		else if (this._audioElement) {
			let e = this._remoteTracks.filter((e) => e.kind === "audio");
			if (e.length > 0 && (this._remoteAudioStream = this.ensureStreamWithTracks(this._remoteAudioStream, e), this._audioElement.srcObject !== this._remoteAudioStream && (this._audioElement.srcObject = this._remoteAudioStream, this.playMediaElement(this._audioElement))), this._videoElement) {
				let e = this._remoteTracks.filter((e) => e.kind === "video");
				e.length > 0 ? (this._remoteVideoStream = this.ensureStreamWithTracks(this._remoteVideoStream, e), this._videoElement.srcObject !== this._remoteVideoStream && (this._videoElement.srcObject = this._remoteVideoStream, this.playMediaElement(this._videoElement))) : this._videoElement.srcObject !== null && this._videoElement.srcObject !== void 0 && (this._videoElement.srcObject = null);
			}
		} else this._videoElement && this._remoteMediaStream && this._videoElement.srcObject !== this._remoteMediaStream && (this._videoElement.srcObject = this._remoteMediaStream, this.playMediaElement(this._videoElement));
	}
	setAudioEnabled(e) {
		if (this._audioMuteExplicitlySet = !0, this._audioEnabled = !!e, this._mediaStream) {
			let e = typeof this._mediaStream.getAudioTracks == "function" ? this._mediaStream.getAudioTracks() : this._mediaStream.getTracks().filter((e) => e.kind === "audio");
			for (let t of e) t.enabled = this._audioEnabled;
		}
		for (let e of this.audioSenders) e.track && (e.track.enabled = this._audioEnabled);
		return this._audioEnabled;
	}
	setVideoEnabled(e) {
		if (this._videoMuteExplicitlySet = !0, this._videoEnabled = !!e, this._mediaStream) {
			let e = typeof this._mediaStream.getVideoTracks == "function" ? this._mediaStream.getVideoTracks() : this._mediaStream.getTracks().filter((e) => e.kind === "video");
			for (let t of e) t.enabled = this._videoEnabled;
		}
		for (let e of this.videoSenders) e.track && (e.track.enabled = this._videoEnabled);
		return this._videoEnabled;
	}
	validateAndSendOnChannel(e, t, n) {
		if (!e) throw new A("WebRTC data channel is not connected.");
		if (!Te(e)) throw new A("WebRTC data channel is not open.");
		let r = typeof t?.sctp?.maxMessageSize == "number" && t.sctp.maxMessageSize > 0 ? t.sctp.maxMessageSize : we, i = new TextEncoder().encode(n).byteLength;
		if (i > r) throw RangeError(`WebRTC data channel message (${i} bytes) exceeds SCTP maxMessageSize (${r} bytes).`);
		e.send(n);
	}
	async connect(e, t, n, r = {}) {
		var i;
		if (!t) throw new A("A non-empty interaction ID is required to connect.");
		let a = r.timeoutMs ?? k;
		if (!Number.isFinite(a) || a <= 0) throw RangeError("timeout_ms must be positive and finite.");
		let o = this.peerConnectionFactory ?? rt();
		if (!o) throw new A("Live Interactions WebRTC support requires a platform RTCPeerConnection or peerConnectionFactory.");
		let s = e.getFetch?.call(e) ?? (typeof globalThis.fetch == "function" ? (e, t) => t == null ? globalThis.fetch(e) : globalThis.fetch(e, t) : void 0);
		if (!s) throw new A("Live Interactions WebRTC support requires a platform fetch implementation.");
		this.close();
		let c = ++this.connectGeneration, l = tt(e, t, r.apiVersion), u = o(this.rtcConfiguration);
		this._peerConnection = u, this.audioSenders = [], this.videoSenders = [];
		let d = /* @__PURE__ */ new Set(), f, p = !1, m = !1, h = !1, g = !1, _, v, y = new Promise((e, t) => {
			_ = e, v = t;
		});
		y.catch(() => {});
		let x = () => {
			let e = this._dataChannel;
			if (e && d.has(e) && Te(e)) return e;
			for (let e of d) if (Te(e)) return e;
		}, C, w = (e = 1e3, t = !0, r = "The WebRTC connection attempt was superseded or closed.") => {
			if (!p) {
				p = !0, f?.abort(), C?.(), C = void 0, this.activeAttemptCleanup === w && (this.activeAttemptCleanup = void 0);
				for (let e of [...d]) try {
					e.close();
				} catch {}
				if (d.clear(), this.connectGeneration === c) this.resetTransportState();
				else try {
					u.close();
				} catch {}
				g || (g = !0, v(new S({
					message: r,
					closeCode: e
				}))), t && !m && (m = !0, n.onclose({ code: e }));
			}
		};
		this.activeAttemptCleanup = w;
		let T = (e) => {
			if (d.has(e)) return;
			d.add(e), e.binaryType = "arraybuffer", this._dataChannel && this._dataChannel.readyState === "open" || (this._dataChannel = e);
			let t = () => {
				p || this.connectGeneration !== c || (this._dataChannel = e, g || (h = !0, g = !0, n.onopen(), _()));
			};
			e.onopen = t, e.onmessage = (e) => {
				p || this.connectGeneration !== c || n.onmessage(e);
			}, e.onerror = (e) => {
				p || this.connectGeneration !== c || (!h && !g ? (g = !0, v(new S({
					message: "WebRTC events data channel failed to open.",
					closeCode: 1006
				}))) : n.onerror(e));
			}, e.onclose = () => {
				if (d.delete(e), p || this.connectGeneration !== c) return;
				let t = x();
				t ? this._dataChannel = t : w(1006, !0, "WebRTC events data channel closed before opening.");
			}, e.readyState === "open" && t();
		};
		try {
			let t;
			try {
				t = await nt(e, l, r.extraHeaders);
			} catch (e) {
				throw new S({
					message: "Live authentication setup failed.",
					httpStatus: ae(e)
				});
			}
			if (p || this.connectGeneration !== c) throw new S({
				message: "The WebRTC connection attempt was superseded or closed.",
				closeCode: 1006
			});
			try {
				(i = this.onPeerConnectionCallback) == null || i.call(this, u);
			} catch {}
			let o = (e) => {
				if (this.connectGeneration === c) {
					if (e.track && !this._remoteTracks.includes(e.track)) this._remoteTracks.push(e.track);
					else if (e.streams?.[0]) for (let t of e.streams[0].getTracks()) this._remoteTracks.includes(t) || this._remoteTracks.push(t);
					this._remoteTracks.length > 0 ? (this._remoteMediaStream = this.ensureStreamWithTracks(this._remoteMediaStream, this._remoteTracks), this.syncMediaElements()) : e.streams?.[0] && (this._remoteMediaStream = e.streams[0], this.syncMediaElements());
				}
			}, d = (e) => {
				if (this.connectGeneration !== c) return;
				let t = e?.channel;
				t && (t.label === void 0 || t.label === "" || t.label === Ce) && T(t);
			}, _ = () => {
				if (p || this.connectGeneration !== c) return;
				let e = u.connectionState === "failed" || u.iceConnectionState === "failed" ? "failed" : u.connectionState === "closed" || u.iceConnectionState === "closed" ? "closed" : void 0;
				if (!e) return;
				let t = e === "failed" && h;
				w(1006, !t, `WebRTC peer connection ${e} during setup.`), t && !m && (m = !0, n.onerror(/* @__PURE__ */ Error("WebRTC peer connection failed.")), n.onclose({ code: 1006 }));
			};
			u.addEventListener("track", o), u.addEventListener("connectionstatechange", _), u.addEventListener("iceconnectionstatechange", _), u.addEventListener("datachannel", d), C = () => {
				u.removeEventListener("track", o), u.removeEventListener("connectionstatechange", _), u.removeEventListener("iceconnectionstatechange", _), u.removeEventListener("datachannel", d);
			};
			let v = !1, b = !1;
			if (this._mediaStream) {
				let e = this._mediaStream.getTracks();
				for (let t of e) {
					t.kind === "audio" ? (v = !0, this._audioMuteExplicitlySet && (t.enabled = this._audioEnabled)) : t.kind === "video" && (b = !0, this._videoMuteExplicitlySet && (t.enabled = this._videoEnabled));
					let e = u.addTrack(t, this._mediaStream);
					e && typeof e == "object" && (t.kind === "audio" ? this.audioSenders.push(e) : t.kind === "video" && this.videoSenders.push(e));
				}
			}
			if (typeof u.addTransceiver == "function") {
				if (!v) {
					let e = u.addTransceiver("audio", { direction: "recvonly" });
					e?.sender && this.audioSenders.push(e.sender);
				}
				if (!b) {
					let e = u.addTransceiver("video", { direction: "recvonly" });
					e?.sender && this.videoSenders.push(e.sender);
				}
			}
			T(u.createDataChannel(Ce));
			let E = Date.now() + a, D = await u.createOffer();
			await u.setLocalDescription(D);
			let ee = u.localDescription?.sdp ?? D.sdp;
			if (!ee) throw new S({ message: "RTCPeerConnection failed to produce an SDP offer." });
			if (p || this.connectGeneration !== c) throw new S({
				message: "The WebRTC connection attempt was superseded or closed.",
				closeCode: 1006
			});
			let te = Math.max(1, E - Date.now());
			f = typeof AbortController == "function" ? new AbortController() : void 0;
			let O = setTimeout(() => {
				f?.abort();
			}, te), k, A;
			try {
				k = await s(l, {
					method: "POST",
					headers: t,
					body: JSON.stringify({ offer_sdp: ee }),
					signal: f?.signal
				});
			} catch {
				throw new S({ message: "WebRTC SDP signaling request failed." });
			} finally {
				clearTimeout(O);
			}
			if (p || this.connectGeneration !== c) throw new S({
				message: "The WebRTC connection attempt was superseded or closed.",
				closeCode: 1006
			});
			if (!k.ok) {
				let e, t;
				try {
					let n = await k.json();
					ce(n) && ce(n.error) && (e = ne(n.error.code), typeof n.error.message == "string" && (t = n.error.message.trim()));
				} catch {}
				throw new S({
					message: t ? `WebRTC SDP signaling failed with HTTP status ${k.status}: ${t}` : `WebRTC SDP signaling failed with HTTP status ${k.status}.`,
					httpStatus: k.status,
					serverCode: e
				});
			}
			try {
				A = await k.json();
			} catch {
				throw new S({ message: "WebRTC SDP signaling response must be valid JSON." });
			}
			let re = ce(A) && typeof A.answer_sdp == "string" ? A.answer_sdp : void 0;
			if (!re) throw new S({ message: "WebRTC SDP signaling response is missing answer_sdp." });
			if (await u.setRemoteDescription({
				type: "answer",
				sdp: re
			}), p || this.connectGeneration !== c) throw new S({
				message: "The WebRTC connection attempt was superseded or closed.",
				closeCode: 1006
			});
			if (!h) {
				let e = Math.max(1, E - Date.now());
				await new Promise((t, n) => {
					let r = setTimeout(() => {
						g || (g = !0, n(new S({
							message: "Timed out waiting for WebRTC events data channel to open.",
							closeCode: 1006
						})));
					}, e);
					y.then(() => {
						clearTimeout(r), t();
					}, (e) => {
						clearTimeout(r), n(e);
					});
				});
			}
			return {
				connect() {},
				send: (e) => {
					if (this.connectGeneration !== c) throw Error("WebRTC data channel is not connected.");
					let t = x() ?? this._dataChannel;
					this.validateAndSendOnChannel(t, u, e);
				},
				flush: () => Ee(x() ?? this._dataChannel),
				close: () => {
					w(1e3, !0);
				}
			};
		} catch (e) {
			throw w(1006, !1), e instanceof b ? e : Error(e instanceof Error ? e.message : "WebRTC live setup failed.");
		}
	}
	resetTransportState() {
		let e = this._peerConnection;
		this._dataChannel = void 0, this._peerConnection = void 0, this._remoteMediaStream = void 0, this._remoteAudioStream = void 0, this._remoteVideoStream = void 0, this._remoteTracks = [], this.audioSenders = [], this.videoSenders = [], this._videoElement && (this._videoElement.srcObject = null), this._audioElement && (this._audioElement.srcObject = null);
		try {
			e?.close();
		} catch {}
	}
	close() {
		if (this.activeAttemptCleanup) {
			let e = this.activeAttemptCleanup;
			this.activeAttemptCleanup = void 0, e(1e3, !0);
		} else this.resetTransportState();
		this.connectGeneration++;
	}
};
async function at(e, t, n, r) {
	let i = new et(t, n);
	try {
		let a = await n.connect(e, t, {
			onopen: () => {},
			onerror: () => i.handleTransportError(),
			onmessage: (e) => i.handleMessage(e?.data),
			onclose: (e) => i.handleClose(e?.code ?? 1e3)
		}, {
			apiVersion: r.apiVersion,
			extraHeaders: r.extraHeaders,
			timeoutMs: r.timeoutMs
		});
		return i.attach(a), i;
	} catch (e) {
		throw i.detach(), e instanceof b || e instanceof A ? e : new S({ message: "Failed to complete WebRTC live setup." });
	}
}
async function ot(e, t, n = {}, r) {
	O();
	let { timeout: i, extraHeaders: a } = me(e, t, r);
	return at(e, t, n.transport instanceof it ? n.transport : new it(), {
		apiVersion: n.api_version,
		extraHeaders: a,
		timeoutMs: i
	});
}
var st = class {};
function j(e, t) {
	return e.replace(/\{([^}]+)\}/g, (e, n) => {
		if (t && Object.prototype.hasOwnProperty.call(t, n)) {
			let e = t[n];
			return e == null ? "" : String(e);
		}
		if (n === "api_version") return e;
		throw Error(`Key '${n}' not found in valueMap.`);
	});
}
function M(e, t, n) {
	for (let r = 0; r < t.length - 1; r++) {
		let i = t[r];
		if (i.endsWith("[]")) {
			let a = i.slice(0, -2);
			if (!(a in e)) {
				if (Array.isArray(n)) e[a] = Array.from({ length: n.length }, () => ({}));
				else throw Error(`Value must be a list given an array path ${i}`);
			}
			if (Array.isArray(e[a])) {
				let i = e[a];
				if (Array.isArray(n)) for (let e = 0; e < i.length; e++) M(i[e], t.slice(r + 1), n[e]);
				else for (let e of i) M(e, t.slice(r + 1), n);
			}
			return;
		}
		if (i.endsWith("[0]")) {
			let a = i.slice(0, -3);
			a in e || (e[a] = [{}]), M(e[a][0], t.slice(r + 1), n);
			return;
		}
		e[i] && typeof e[i] == "object" || (e[i] = {}), e = e[i];
	}
	let r = t[t.length - 1], i = e[r];
	if (i !== void 0) {
		if (!n || typeof n == "object" && Object.keys(n).length === 0 || n === i) return;
		if (typeof i == "object" && typeof n == "object" && i !== null && n !== null) Object.assign(i, n);
		else throw Error(`Cannot set value for an existing key. Key: ${r}`);
	} else r === "_self" && typeof n == "object" && n && !Array.isArray(n) ? Object.assign(e, n) : e[r] = n;
}
function N(e, t, n = void 0) {
	try {
		if (t.length === 1 && t[0] === "_self") return e;
		for (let r = 0; r < t.length; r++) {
			if (typeof e != "object" || !e) return n;
			let i = t[r];
			if (i.endsWith("[]")) {
				let a = i.slice(0, -2);
				if (a in e) {
					let i = e[a];
					return Array.isArray(i) ? i.map((e) => N(e, t.slice(r + 1), n)) : n;
				}
				return n;
			}
			e = e[i];
		}
		return e;
	} catch (e) {
		if (e instanceof TypeError) return n;
		throw e;
	}
}
function ct(e, t) {
	for (let [n, r] of Object.entries(t)) {
		let t = n.split("."), i = r.split("."), a = /* @__PURE__ */ new Set(), o = -1;
		for (let e = 0; e < t.length; e++) if (t[e] === "*") {
			o = e;
			break;
		}
		if (o !== -1 && i.length > o) for (let e = o; e < i.length; e++) {
			let t = i[e];
			t !== "*" && !t.endsWith("[]") && !t.endsWith("[0]") && a.add(t);
		}
		lt(e, t, i, 0, a);
	}
}
function lt(e, t, n, r, i) {
	if (r >= t.length || typeof e != "object" || !e) return;
	let a = t[r];
	if (a.endsWith("[]")) {
		let o = a.slice(0, -2), s = e;
		if (o in s && Array.isArray(s[o])) for (let e of s[o]) lt(e, t, n, r + 1, i);
	} else if (a === "*") {
		if (typeof e == "object" && e && !Array.isArray(e)) {
			let t = e, a = Object.keys(t).filter((e) => !e.startsWith("_") && !i.has(e)), o = {};
			for (let e of a) o[e] = t[e];
			for (let [e, i] of Object.entries(o)) {
				let a = [];
				for (let t of n.slice(r)) t === "*" ? a.push(e) : a.push(t);
				M(t, a, i);
			}
			for (let e of a) delete t[e];
		}
	} else {
		let o = e;
		a in o && lt(o[a], t, n, r + 1, i);
	}
}
function ut(e) {
	if (typeof e != "string") throw Error("fromImageBytes must be a string");
	return e;
}
function dt(e) {
	let t = {}, n = N(e, ["operationName"]);
	n != null && M(t, ["operationName"], n);
	let r = N(e, ["resourceName"]);
	return r != null && M(t, ["_url", "resourceName"], r), t;
}
function ft(e) {
	let t = {}, n = N(e, ["name"]);
	n != null && M(t, ["name"], n);
	let r = N(e, ["metadata"]);
	r != null && M(t, ["metadata"], r);
	let i = N(e, ["done"]);
	i != null && M(t, ["done"], i);
	let a = N(e, ["error"]);
	a != null && M(t, ["error"], a);
	let o = N(e, ["response", "generateVideoResponse"]);
	return o != null && M(t, ["response"], mt(o)), t;
}
function pt(e) {
	let t = {}, n = N(e, ["name"]);
	n != null && M(t, ["name"], n);
	let r = N(e, ["metadata"]);
	r != null && M(t, ["metadata"], r);
	let i = N(e, ["done"]);
	i != null && M(t, ["done"], i);
	let a = N(e, ["error"]);
	a != null && M(t, ["error"], a);
	let o = N(e, ["response"]);
	return o != null && M(t, ["response"], ht(o)), t;
}
function mt(e) {
	let t = {}, n = N(e, ["generatedSamples"]);
	if (n != null) {
		let e = n;
		Array.isArray(e) && (e = e.map((e) => function(e) {
			let t = {}, n = N(e, ["video"]);
			return n != null && M(t, ["video"], St(n)), t;
		}(e))), M(t, ["generatedVideos"], e);
	}
	let r = N(e, ["raiMediaFilteredCount"]);
	r != null && M(t, ["raiMediaFilteredCount"], r);
	let i = N(e, ["raiMediaFilteredReasons"]);
	return i != null && M(t, ["raiMediaFilteredReasons"], i), t;
}
function ht(e) {
	let t = {}, n = N(e, ["videos"]);
	if (n != null) {
		let e = n;
		Array.isArray(e) && (e = e.map((e) => function(e) {
			let t = {}, n = N(e, ["_self"]);
			return n != null && M(t, ["video"], Ct(n)), t;
		}(e))), M(t, ["generatedVideos"], e);
	}
	let r = N(e, ["raiMediaFilteredCount"]);
	r != null && M(t, ["raiMediaFilteredCount"], r);
	let i = N(e, ["raiMediaFilteredReasons"]);
	return i != null && M(t, ["raiMediaFilteredReasons"], i), t;
}
function gt(e) {
	let t = {}, n = N(e, ["operationName"]);
	return n != null && M(t, ["_url", "operationName"], n), t;
}
function _t(e) {
	let t = {}, n = N(e, ["operationName"]);
	return n != null && M(t, ["_url", "operationName"], n), t;
}
function vt(e) {
	let t = {}, n = N(e, ["name"]);
	n != null && M(t, ["name"], n);
	let r = N(e, ["metadata"]);
	r != null && M(t, ["metadata"], r);
	let i = N(e, ["done"]);
	i != null && M(t, ["done"], i);
	let a = N(e, ["error"]);
	a != null && M(t, ["error"], a);
	let o = N(e, ["response"]);
	return o != null && M(t, ["response"], yt(o)), t;
}
function yt(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["parent"]);
	r != null && M(t, ["parent"], r);
	let i = N(e, ["documentName"]);
	return i != null && M(t, ["documentName"], i), t;
}
function bt(e) {
	let t = {}, n = N(e, ["name"]);
	n != null && M(t, ["name"], n);
	let r = N(e, ["metadata"]);
	r != null && M(t, ["metadata"], r);
	let i = N(e, ["done"]);
	i != null && M(t, ["done"], i);
	let a = N(e, ["error"]);
	a != null && M(t, ["error"], a);
	let o = N(e, ["response"]);
	return o != null && M(t, ["response"], xt(o)), t;
}
function xt(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["parent"]);
	r != null && M(t, ["parent"], r);
	let i = N(e, ["documentName"]);
	return i != null && M(t, ["documentName"], i), t;
}
function St(e) {
	let t = {}, n = N(e, ["uri"]);
	n != null && M(t, ["uri"], n);
	let r = N(e, ["encodedVideo"]);
	r != null && M(t, ["videoBytes"], ut(r));
	let i = N(e, ["encoding"]);
	return i != null && M(t, ["mimeType"], i), t;
}
function Ct(e) {
	let t = {}, n = N(e, ["gcsUri"]);
	n != null && M(t, ["uri"], n);
	let r = N(e, ["bytesBase64Encoded"]);
	r != null && M(t, ["videoBytes"], ut(r));
	let i = N(e, ["mimeType"]);
	return i != null && M(t, ["mimeType"], i), t;
}
var wt;
{
	let e = wt ||= {};
	e.CONTENT_LAYER_UNSPECIFIED = "CONTENT_LAYER_UNSPECIFIED", e.PAGE_IMAGE = "PAGE_IMAGE", e.PAGE_TEXT = "PAGE_TEXT";
}
var Tt;
{
	let e = Tt ||= {};
	e.CONTENT_LAYER_UNSPECIFIED = "CONTENT_LAYER_UNSPECIFIED", e.DATA = "DATA", e.FORMULAS = "FORMULAS", e.VISUAL = "VISUAL";
}
var Et;
{
	let e = Et ||= {};
	e.MEDIA_PROCESSING_UNSPECIFIED = "MEDIA_PROCESSING_UNSPECIFIED", e.STATIC = "STATIC", e.AGENTIC = "AGENTIC";
}
var en;
{
	let e = en ||= {};
	e.TOOL_TYPE_UNSPECIFIED = "TOOL_TYPE_UNSPECIFIED", e.GOOGLE_SEARCH_WEB = "GOOGLE_SEARCH_WEB", e.GOOGLE_SEARCH_IMAGE = "GOOGLE_SEARCH_IMAGE", e.URL_CONTEXT = "URL_CONTEXT", e.GOOGLE_MAPS = "GOOGLE_MAPS", e.FILE_SEARCH = "FILE_SEARCH", e.MEDIA_PROCESSING = "MEDIA_PROCESSING";
}
var tn;
{
	let e = tn ||= {};
	e.OUTCOME_UNSPECIFIED = "OUTCOME_UNSPECIFIED", e.OUTCOME_OK = "OUTCOME_OK", e.OUTCOME_FAILED = "OUTCOME_FAILED", e.OUTCOME_DEADLINE_EXCEEDED = "OUTCOME_DEADLINE_EXCEEDED";
}
var nn;
{
	let e = nn ||= {};
	e.LANGUAGE_UNSPECIFIED = "LANGUAGE_UNSPECIFIED", e.PYTHON = "PYTHON";
}
var rn;
{
	let e = rn ||= {};
	e.SCHEDULING_UNSPECIFIED = "SCHEDULING_UNSPECIFIED", e.SILENT = "SILENT", e.WHEN_IDLE = "WHEN_IDLE", e.INTERRUPT = "INTERRUPT";
}
var an;
{
	let e = an ||= {};
	e.CONTENT_LAYER_UNSPECIFIED = "CONTENT_LAYER_UNSPECIFIED", e.FRAMES = "FRAMES", e.AUDIO = "AUDIO", e.TRANSCRIPT = "TRANSCRIPT";
}
var on;
{
	let e = on ||= {};
	e.TYPE_UNSPECIFIED = "TYPE_UNSPECIFIED", e.STRING = "STRING", e.NUMBER = "NUMBER", e.INTEGER = "INTEGER", e.BOOLEAN = "BOOLEAN", e.ARRAY = "ARRAY", e.OBJECT = "OBJECT", e.NULL = "NULL";
}
var sn;
{
	let e = sn ||= {};
	e.AUTH_TYPE_UNSPECIFIED = "AUTH_TYPE_UNSPECIFIED", e.NO_AUTH = "NO_AUTH", e.API_KEY_AUTH = "API_KEY_AUTH", e.HTTP_BASIC_AUTH = "HTTP_BASIC_AUTH", e.GOOGLE_SERVICE_ACCOUNT_AUTH = "GOOGLE_SERVICE_ACCOUNT_AUTH", e.OAUTH = "OAUTH", e.OIDC_AUTH = "OIDC_AUTH";
}
var cn;
{
	let e = cn ||= {};
	e.HTTP_IN_UNSPECIFIED = "HTTP_IN_UNSPECIFIED", e.HTTP_IN_QUERY = "HTTP_IN_QUERY", e.HTTP_IN_HEADER = "HTTP_IN_HEADER", e.HTTP_IN_PATH = "HTTP_IN_PATH", e.HTTP_IN_BODY = "HTTP_IN_BODY", e.HTTP_IN_COOKIE = "HTTP_IN_COOKIE";
}
var ln;
{
	let e = ln ||= {};
	e.API_SPEC_UNSPECIFIED = "API_SPEC_UNSPECIFIED", e.SIMPLE_SEARCH = "SIMPLE_SEARCH", e.ELASTIC_SEARCH = "ELASTIC_SEARCH";
}
var un;
{
	let e = un ||= {};
	e.SAFETY_POLICY_UNSPECIFIED = "SAFETY_POLICY_UNSPECIFIED", e.FINANCIAL_TRANSACTIONS = "FINANCIAL_TRANSACTIONS", e.SENSITIVE_DATA_MODIFICATION = "SENSITIVE_DATA_MODIFICATION", e.COMMUNICATION_TOOL = "COMMUNICATION_TOOL", e.ACCOUNT_CREATION = "ACCOUNT_CREATION", e.DATA_MODIFICATION = "DATA_MODIFICATION", e.USER_CONSENT_MANAGEMENT = "USER_CONSENT_MANAGEMENT", e.LEGAL_TERMS_AND_AGREEMENTS = "LEGAL_TERMS_AND_AGREEMENTS";
}
var dn;
{
	let e = dn ||= {};
	e.ENVIRONMENT_UNSPECIFIED = "ENVIRONMENT_UNSPECIFIED", e.ENVIRONMENT_BROWSER = "ENVIRONMENT_BROWSER", e.ENVIRONMENT_MOBILE = "ENVIRONMENT_MOBILE", e.ENVIRONMENT_DESKTOP = "ENVIRONMENT_DESKTOP";
}
var fn;
{
	let e = fn ||= {};
	e.PHISH_BLOCK_THRESHOLD_UNSPECIFIED = "PHISH_BLOCK_THRESHOLD_UNSPECIFIED", e.BLOCK_LOW_AND_ABOVE = "BLOCK_LOW_AND_ABOVE", e.BLOCK_MEDIUM_AND_ABOVE = "BLOCK_MEDIUM_AND_ABOVE", e.BLOCK_HIGH_AND_ABOVE = "BLOCK_HIGH_AND_ABOVE", e.BLOCK_HIGHER_AND_ABOVE = "BLOCK_HIGHER_AND_ABOVE", e.BLOCK_VERY_HIGH_AND_ABOVE = "BLOCK_VERY_HIGH_AND_ABOVE", e.BLOCK_ONLY_EXTREMELY_HIGH = "BLOCK_ONLY_EXTREMELY_HIGH";
}
var pn;
{
	let e = pn ||= {};
	e.UNSPECIFIED = "UNSPECIFIED", e.BLOCKING = "BLOCKING", e.NON_BLOCKING = "NON_BLOCKING";
}
var mn;
{
	let e = mn ||= {};
	e.MODE_UNSPECIFIED = "MODE_UNSPECIFIED", e.MODE_DYNAMIC = "MODE_DYNAMIC";
}
var hn;
{
	let e = hn ||= {};
	e.TEXT_NORMALIZATION_UNSPECIFIED = "TEXT_NORMALIZATION_UNSPECIFIED", e.AUTO = "AUTO", e.ENABLED = "ENABLED", e.DISABLED = "DISABLED";
}
var gn;
{
	let e = gn ||= {};
	e.THINKING_LEVEL_UNSPECIFIED = "THINKING_LEVEL_UNSPECIFIED", e.MINIMAL = "MINIMAL", e.LOW = "LOW", e.MEDIUM = "MEDIUM", e.HIGH = "HIGH", e.XHIGH = "XHIGH";
}
var _n;
{
	let e = _n ||= {};
	e.DONT_ALLOW = "DONT_ALLOW", e.ALLOW_ADULT = "ALLOW_ADULT", e.ALLOW_ALL = "ALLOW_ALL";
}
var vn;
{
	let e = vn ||= {};
	e.PROMINENT_PEOPLE_UNSPECIFIED = "PROMINENT_PEOPLE_UNSPECIFIED", e.ALLOW_PROMINENT_PEOPLE = "ALLOW_PROMINENT_PEOPLE", e.BLOCK_PROMINENT_PEOPLE = "BLOCK_PROMINENT_PEOPLE";
}
var yn;
{
	let e = yn ||= {};
	e.HARM_CATEGORY_UNSPECIFIED = "HARM_CATEGORY_UNSPECIFIED", e.HARM_CATEGORY_HARASSMENT = "HARM_CATEGORY_HARASSMENT", e.HARM_CATEGORY_HATE_SPEECH = "HARM_CATEGORY_HATE_SPEECH", e.HARM_CATEGORY_SEXUALLY_EXPLICIT = "HARM_CATEGORY_SEXUALLY_EXPLICIT", e.HARM_CATEGORY_DANGEROUS_CONTENT = "HARM_CATEGORY_DANGEROUS_CONTENT", e.HARM_CATEGORY_CIVIC_INTEGRITY = "HARM_CATEGORY_CIVIC_INTEGRITY", e.HARM_CATEGORY_JAILBREAK = "HARM_CATEGORY_JAILBREAK", e.HARM_CATEGORY_IMAGE_HATE = "HARM_CATEGORY_IMAGE_HATE", e.HARM_CATEGORY_IMAGE_DANGEROUS_CONTENT = "HARM_CATEGORY_IMAGE_DANGEROUS_CONTENT", e.HARM_CATEGORY_IMAGE_HARASSMENT = "HARM_CATEGORY_IMAGE_HARASSMENT", e.HARM_CATEGORY_IMAGE_SEXUALLY_EXPLICIT = "HARM_CATEGORY_IMAGE_SEXUALLY_EXPLICIT";
}
var bn;
{
	let e = bn ||= {};
	e.HARM_BLOCK_METHOD_UNSPECIFIED = "HARM_BLOCK_METHOD_UNSPECIFIED", e.SEVERITY = "SEVERITY", e.PROBABILITY = "PROBABILITY";
}
var xn;
{
	let e = xn ||= {};
	e.HARM_BLOCK_THRESHOLD_UNSPECIFIED = "HARM_BLOCK_THRESHOLD_UNSPECIFIED", e.BLOCK_LOW_AND_ABOVE = "BLOCK_LOW_AND_ABOVE", e.BLOCK_MEDIUM_AND_ABOVE = "BLOCK_MEDIUM_AND_ABOVE", e.BLOCK_ONLY_HIGH = "BLOCK_ONLY_HIGH", e.BLOCK_NONE = "BLOCK_NONE", e.OFF = "OFF";
}
var Sn;
{
	let e = Sn ||= {};
	e.MODE_UNSPECIFIED = "MODE_UNSPECIFIED", e.AUTO = "AUTO", e.ANY = "ANY", e.NONE = "NONE", e.VALIDATED = "VALIDATED";
}
var Cn;
{
	let e = Cn ||= {};
	e.MODE_UNSPECIFIED = "MODE_UNSPECIFIED", e.VERBATIM = "VERBATIM", e.SMART = "SMART";
}
var wn;
{
	let e = wn ||= {};
	e.FINISH_REASON_UNSPECIFIED = "FINISH_REASON_UNSPECIFIED", e.STOP = "STOP", e.MAX_TOKENS = "MAX_TOKENS", e.SAFETY = "SAFETY", e.RECITATION = "RECITATION", e.LANGUAGE = "LANGUAGE", e.OTHER = "OTHER", e.BLOCKLIST = "BLOCKLIST", e.PROHIBITED_CONTENT = "PROHIBITED_CONTENT", e.SPII = "SPII", e.MALFORMED_FUNCTION_CALL = "MALFORMED_FUNCTION_CALL", e.IMAGE_SAFETY = "IMAGE_SAFETY", e.IMAGE_PROHIBITED_CONTENT = "IMAGE_PROHIBITED_CONTENT", e.IMAGE_OTHER = "IMAGE_OTHER", e.NO_IMAGE = "NO_IMAGE", e.IMAGE_RECITATION = "IMAGE_RECITATION", e.UNEXPECTED_TOOL_CALL = "UNEXPECTED_TOOL_CALL", e.TOO_MANY_TOOL_CALLS = "TOO_MANY_TOOL_CALLS", e.MISSING_THOUGHT_SIGNATURE = "MISSING_THOUGHT_SIGNATURE", e.MALFORMED_RESPONSE = "MALFORMED_RESPONSE", e.ESCALATION = "ESCALATION", e.PUP_LIMITED_DISABLED = "PUP_LIMITED_DISABLED", e.CONTINUATION = "CONTINUATION", e.MODEL_ARMOR = "MODEL_ARMOR";
}
var Tn;
{
	let e = Tn ||= {};
	e.HARM_PROBABILITY_UNSPECIFIED = "HARM_PROBABILITY_UNSPECIFIED", e.NEGLIGIBLE = "NEGLIGIBLE", e.LOW = "LOW", e.MEDIUM = "MEDIUM", e.HIGH = "HIGH";
}
var En;
{
	let e = En ||= {};
	e.HARM_SEVERITY_UNSPECIFIED = "HARM_SEVERITY_UNSPECIFIED", e.HARM_SEVERITY_NEGLIGIBLE = "HARM_SEVERITY_NEGLIGIBLE", e.HARM_SEVERITY_LOW = "HARM_SEVERITY_LOW", e.HARM_SEVERITY_MEDIUM = "HARM_SEVERITY_MEDIUM", e.HARM_SEVERITY_HIGH = "HARM_SEVERITY_HIGH";
}
var er;
{
	let e = er ||= {};
	e.URL_RETRIEVAL_STATUS_UNSPECIFIED = "URL_RETRIEVAL_STATUS_UNSPECIFIED", e.URL_RETRIEVAL_STATUS_SUCCESS = "URL_RETRIEVAL_STATUS_SUCCESS", e.URL_RETRIEVAL_STATUS_ERROR = "URL_RETRIEVAL_STATUS_ERROR", e.URL_RETRIEVAL_STATUS_PAYWALL = "URL_RETRIEVAL_STATUS_PAYWALL", e.URL_RETRIEVAL_STATUS_UNSAFE = "URL_RETRIEVAL_STATUS_UNSAFE";
}
var tr;
{
	let e = tr ||= {};
	e.TRAFFIC_TYPE_UNSPECIFIED = "TRAFFIC_TYPE_UNSPECIFIED", e.ON_DEMAND = "ON_DEMAND", e.ON_DEMAND_PRIORITY = "ON_DEMAND_PRIORITY", e.ON_DEMAND_FLEX = "ON_DEMAND_FLEX", e.ON_DEMAND_OFFPEAK = "ON_DEMAND_OFFPEAK", e.PROVISIONED_THROUGHPUT = "PROVISIONED_THROUGHPUT";
}
var nr;
{
	let e = nr ||= {};
	e.MODALITY_UNSPECIFIED = "MODALITY_UNSPECIFIED", e.TEXT = "TEXT", e.IMAGE = "IMAGE", e.VIDEO = "VIDEO", e.AUDIO = "AUDIO", e.DOCUMENT = "DOCUMENT";
}
var rr;
{
	let e = rr ||= {};
	e.BLOCKED_REASON_UNSPECIFIED = "BLOCKED_REASON_UNSPECIFIED", e.SAFETY = "SAFETY", e.OTHER = "OTHER", e.BLOCKLIST = "BLOCKLIST", e.PROHIBITED_CONTENT = "PROHIBITED_CONTENT", e.IMAGE_SAFETY = "IMAGE_SAFETY", e.MODEL_ARMOR = "MODEL_ARMOR", e.JAILBREAK = "JAILBREAK";
}
var ir;
{
	let e = ir ||= {};
	e.MODEL_STAGE_UNSPECIFIED = "MODEL_STAGE_UNSPECIFIED", e.UNSTABLE_EXPERIMENTAL = "UNSTABLE_EXPERIMENTAL", e.EXPERIMENTAL = "EXPERIMENTAL", e.PREVIEW = "PREVIEW", e.STABLE = "STABLE", e.LEGACY = "LEGACY", e.DEPRECATED = "DEPRECATED", e.RETIRED = "RETIRED";
}
var ar;
{
	let e = ar ||= {};
	e.UNSPECIFIED = "unspecified", e.FLEX = "flex", e.STANDARD = "standard", e.PRIORITY = "priority";
}
var or;
{
	let e = or ||= {};
	e.MEDIA_RESOLUTION_UNSPECIFIED = "MEDIA_RESOLUTION_UNSPECIFIED", e.MEDIA_RESOLUTION_LOW = "MEDIA_RESOLUTION_LOW", e.MEDIA_RESOLUTION_MEDIUM = "MEDIA_RESOLUTION_MEDIUM", e.MEDIA_RESOLUTION_HIGH = "MEDIA_RESOLUTION_HIGH";
}
var sr;
{
	let e = sr ||= {};
	e.MODALITY_UNSPECIFIED = "MODALITY_UNSPECIFIED", e.TEXT = "TEXT", e.IMAGE = "IMAGE", e.AUDIO = "AUDIO", e.VIDEO = "VIDEO";
}
var cr;
{
	let e = cr ||= {};
	e.DELIVERY_UNSPECIFIED = "DELIVERY_UNSPECIFIED", e.INLINE = "INLINE", e.URI = "URI";
}
var lr;
{
	let e = lr ||= {};
	e.ASPECT_RATIO_UNSPECIFIED = "ASPECT_RATIO_UNSPECIFIED", e.ASPECT_RATIO_ONE_BY_ONE = "ASPECT_RATIO_ONE_BY_ONE", e.ASPECT_RATIO_TWO_BY_THREE = "ASPECT_RATIO_TWO_BY_THREE", e.ASPECT_RATIO_THREE_BY_TWO = "ASPECT_RATIO_THREE_BY_TWO", e.ASPECT_RATIO_THREE_BY_FOUR = "ASPECT_RATIO_THREE_BY_FOUR", e.ASPECT_RATIO_FOUR_BY_THREE = "ASPECT_RATIO_FOUR_BY_THREE", e.ASPECT_RATIO_FOUR_BY_FIVE = "ASPECT_RATIO_FOUR_BY_FIVE", e.ASPECT_RATIO_FIVE_BY_FOUR = "ASPECT_RATIO_FIVE_BY_FOUR", e.ASPECT_RATIO_NINE_BY_SIXTEEN = "ASPECT_RATIO_NINE_BY_SIXTEEN", e.ASPECT_RATIO_SIXTEEN_BY_NINE = "ASPECT_RATIO_SIXTEEN_BY_NINE", e.ASPECT_RATIO_TWENTY_ONE_BY_NINE = "ASPECT_RATIO_TWENTY_ONE_BY_NINE", e.ASPECT_RATIO_ONE_BY_EIGHT = "ASPECT_RATIO_ONE_BY_EIGHT", e.ASPECT_RATIO_EIGHT_BY_ONE = "ASPECT_RATIO_EIGHT_BY_ONE", e.ASPECT_RATIO_ONE_BY_FOUR = "ASPECT_RATIO_ONE_BY_FOUR", e.ASPECT_RATIO_FOUR_BY_ONE = "ASPECT_RATIO_FOUR_BY_ONE";
}
var ur;
{
	let e = ur ||= {};
	e.IMAGE_SIZE_UNSPECIFIED = "IMAGE_SIZE_UNSPECIFIED", e.IMAGE_SIZE_FIVE_TWELVE = "IMAGE_SIZE_FIVE_TWELVE", e.IMAGE_SIZE_ONE_K = "IMAGE_SIZE_ONE_K", e.IMAGE_SIZE_TWO_K = "IMAGE_SIZE_TWO_K", e.IMAGE_SIZE_FOUR_K = "IMAGE_SIZE_FOUR_K";
}
var dr;
{
	let e = dr ||= {};
	e.TUNING_MODE_UNSPECIFIED = "TUNING_MODE_UNSPECIFIED", e.TUNING_MODE_FULL = "TUNING_MODE_FULL", e.TUNING_MODE_PEFT_ADAPTER = "TUNING_MODE_PEFT_ADAPTER";
}
var fr;
{
	let e = fr ||= {};
	e.ADAPTER_SIZE_UNSPECIFIED = "ADAPTER_SIZE_UNSPECIFIED", e.ADAPTER_SIZE_ONE = "ADAPTER_SIZE_ONE", e.ADAPTER_SIZE_TWO = "ADAPTER_SIZE_TWO", e.ADAPTER_SIZE_FOUR = "ADAPTER_SIZE_FOUR", e.ADAPTER_SIZE_EIGHT = "ADAPTER_SIZE_EIGHT", e.ADAPTER_SIZE_SIXTEEN = "ADAPTER_SIZE_SIXTEEN", e.ADAPTER_SIZE_THIRTY_TWO = "ADAPTER_SIZE_THIRTY_TWO";
}
var pr;
{
	let e = pr ||= {};
	e.RESPONSE_PARSE_TYPE_UNSPECIFIED = "RESPONSE_PARSE_TYPE_UNSPECIFIED", e.IDENTITY = "IDENTITY", e.REGEX_EXTRACT = "REGEX_EXTRACT";
}
var mr;
{
	let e = mr ||= {};
	e.MATCH_OPERATION_UNSPECIFIED = "MATCH_OPERATION_UNSPECIFIED", e.REGEX_CONTAINS = "REGEX_CONTAINS", e.PARTIAL_MATCH = "PARTIAL_MATCH", e.EXACT_MATCH = "EXACT_MATCH";
}
var hr;
{
	let e = hr ||= {};
	e.REINFORCEMENT_TUNING_THINKING_LEVEL_UNSPECIFIED = "REINFORCEMENT_TUNING_THINKING_LEVEL_UNSPECIFIED", e.MINIMAL = "MINIMAL", e.LOW = "LOW", e.MEDIUM = "MEDIUM", e.HIGH = "HIGH";
}
var gr;
{
	let e = gr ||= {};
	e.JOB_STATE_UNSPECIFIED = "JOB_STATE_UNSPECIFIED", e.JOB_STATE_QUEUED = "JOB_STATE_QUEUED", e.JOB_STATE_PENDING = "JOB_STATE_PENDING", e.JOB_STATE_RUNNING = "JOB_STATE_RUNNING", e.JOB_STATE_SUCCEEDED = "JOB_STATE_SUCCEEDED", e.JOB_STATE_FAILED = "JOB_STATE_FAILED", e.JOB_STATE_CANCELLING = "JOB_STATE_CANCELLING", e.JOB_STATE_CANCELLED = "JOB_STATE_CANCELLED", e.JOB_STATE_PAUSED = "JOB_STATE_PAUSED", e.JOB_STATE_EXPIRED = "JOB_STATE_EXPIRED", e.JOB_STATE_UPDATING = "JOB_STATE_UPDATING", e.JOB_STATE_PARTIALLY_SUCCEEDED = "JOB_STATE_PARTIALLY_SUCCEEDED";
}
var _r;
{
	let e = _r ||= {};
	e.TUNING_JOB_STATE_UNSPECIFIED = "TUNING_JOB_STATE_UNSPECIFIED", e.TUNING_JOB_STATE_WAITING_FOR_QUOTA = "TUNING_JOB_STATE_WAITING_FOR_QUOTA", e.TUNING_JOB_STATE_PROCESSING_DATASET = "TUNING_JOB_STATE_PROCESSING_DATASET", e.TUNING_JOB_STATE_WAITING_FOR_CAPACITY = "TUNING_JOB_STATE_WAITING_FOR_CAPACITY", e.TUNING_JOB_STATE_TUNING = "TUNING_JOB_STATE_TUNING", e.TUNING_JOB_STATE_POST_PROCESSING = "TUNING_JOB_STATE_POST_PROCESSING";
}
var vr;
{
	let e = vr ||= {};
	e.AGGREGATION_METRIC_UNSPECIFIED = "AGGREGATION_METRIC_UNSPECIFIED", e.AVERAGE = "AVERAGE", e.MODE = "MODE", e.STANDARD_DEVIATION = "STANDARD_DEVIATION", e.VARIANCE = "VARIANCE", e.MINIMUM = "MINIMUM", e.MAXIMUM = "MAXIMUM", e.MEDIAN = "MEDIAN", e.PERCENTILE_P90 = "PERCENTILE_P90", e.PERCENTILE_P95 = "PERCENTILE_P95", e.PERCENTILE_P99 = "PERCENTILE_P99";
}
var yr;
{
	let e = yr ||= {};
	e.PAIRWISE_CHOICE_UNSPECIFIED = "PAIRWISE_CHOICE_UNSPECIFIED", e.BASELINE = "BASELINE", e.CANDIDATE = "CANDIDATE", e.TIE = "TIE";
}
var br;
{
	let e = br ||= {};
	e.VIDEO_ORIENTATION_UNSPECIFIED = "VIDEO_ORIENTATION_UNSPECIFIED", e.LANDSCAPE = "LANDSCAPE", e.PORTRAIT = "PORTRAIT";
}
var xr;
{
	let e = xr ||= {};
	e.TUNING_SPEED_UNSPECIFIED = "TUNING_SPEED_UNSPECIFIED", e.REGULAR = "REGULAR", e.FAST = "FAST";
}
var Sr;
{
	let e = Sr ||= {};
	e.TUNING_TASK_UNSPECIFIED = "TUNING_TASK_UNSPECIFIED", e.TUNING_TASK_I2V = "TUNING_TASK_I2V", e.TUNING_TASK_T2V = "TUNING_TASK_T2V", e.TUNING_TASK_R2V = "TUNING_TASK_R2V";
}
var Cr;
{
	let e = Cr ||= {};
	e.STATE_UNSPECIFIED = "STATE_UNSPECIFIED", e.STATE_PENDING = "STATE_PENDING", e.STATE_ACTIVE = "STATE_ACTIVE", e.STATE_FAILED = "STATE_FAILED";
}
var wr;
{
	let e = wr ||= {};
	e.MEDIA_RESOLUTION_UNSPECIFIED = "MEDIA_RESOLUTION_UNSPECIFIED", e.MEDIA_RESOLUTION_LOW = "MEDIA_RESOLUTION_LOW", e.MEDIA_RESOLUTION_MEDIUM = "MEDIA_RESOLUTION_MEDIUM", e.MEDIA_RESOLUTION_HIGH = "MEDIA_RESOLUTION_HIGH", e.MEDIA_RESOLUTION_ULTRA_HIGH = "MEDIA_RESOLUTION_ULTRA_HIGH";
}
var Tr;
{
	let e = Tr ||= {};
	e.REFERENCE_TYPE_UNSPECIFIED = "REFERENCE_TYPE_UNSPECIFIED", e.BASE_IMAGE = "BASE_IMAGE", e.MASK = "MASK";
}
var Er;
{
	let e = Er ||= {};
	e.COLLECTION = "COLLECTION";
}
var ei;
{
	let e = ei ||= {};
	e.FEATURE_SELECTION_PREFERENCE_UNSPECIFIED = "FEATURE_SELECTION_PREFERENCE_UNSPECIFIED", e.PRIORITIZE_QUALITY = "PRIORITIZE_QUALITY", e.BALANCED = "BALANCED", e.PRIORITIZE_COST = "PRIORITIZE_COST";
}
var ti;
{
	let e = ti ||= {};
	e.BACKGROUND_UNSPECIFIED = "BACKGROUND_UNSPECIFIED", e.AUTO = "AUTO", e.TRANSPARENT = "TRANSPARENT", e.OPAQUE = "OPAQUE";
}
var ni;
{
	let e = ni ||= {};
	e.TASK_UNSPECIFIED = "TASK_UNSPECIFIED", e.UPSCALE = "UPSCALE", e.SVG_LAYERING = "SVG_LAYERING";
}
var ri;
{
	let e = ri ||= {};
	e.PREDICT = "PREDICT", e.EMBED_CONTENT = "EMBED_CONTENT", e.BATCH_EMBED_CONTENTS = "BATCH_EMBED_CONTENTS";
}
var ii;
{
	let e = ii ||= {};
	e.BLOCK_LOW_AND_ABOVE = "BLOCK_LOW_AND_ABOVE", e.BLOCK_MEDIUM_AND_ABOVE = "BLOCK_MEDIUM_AND_ABOVE", e.BLOCK_ONLY_HIGH = "BLOCK_ONLY_HIGH", e.BLOCK_NONE = "BLOCK_NONE";
}
var ai;
{
	let e = ai ||= {};
	e.auto = "auto", e.en = "en", e.ja = "ja", e.ko = "ko", e.hi = "hi", e.zh = "zh", e.pt = "pt", e.es = "es";
}
var oi;
{
	let e = oi ||= {};
	e.MASK_MODE_DEFAULT = "MASK_MODE_DEFAULT", e.MASK_MODE_USER_PROVIDED = "MASK_MODE_USER_PROVIDED", e.MASK_MODE_BACKGROUND = "MASK_MODE_BACKGROUND", e.MASK_MODE_FOREGROUND = "MASK_MODE_FOREGROUND", e.MASK_MODE_SEMANTIC = "MASK_MODE_SEMANTIC";
}
var si;
{
	let e = si ||= {};
	e.CONTROL_TYPE_DEFAULT = "CONTROL_TYPE_DEFAULT", e.CONTROL_TYPE_CANNY = "CONTROL_TYPE_CANNY", e.CONTROL_TYPE_SCRIBBLE = "CONTROL_TYPE_SCRIBBLE", e.CONTROL_TYPE_FACE_MESH = "CONTROL_TYPE_FACE_MESH";
}
var ci;
{
	let e = ci ||= {};
	e.SUBJECT_TYPE_DEFAULT = "SUBJECT_TYPE_DEFAULT", e.SUBJECT_TYPE_PERSON = "SUBJECT_TYPE_PERSON", e.SUBJECT_TYPE_ANIMAL = "SUBJECT_TYPE_ANIMAL", e.SUBJECT_TYPE_PRODUCT = "SUBJECT_TYPE_PRODUCT";
}
var li;
{
	let e = li ||= {};
	e.EDIT_MODE_DEFAULT = "EDIT_MODE_DEFAULT", e.EDIT_MODE_INPAINT_REMOVAL = "EDIT_MODE_INPAINT_REMOVAL", e.EDIT_MODE_INPAINT_INSERTION = "EDIT_MODE_INPAINT_INSERTION", e.EDIT_MODE_OUTPAINT = "EDIT_MODE_OUTPAINT", e.EDIT_MODE_CONTROLLED_EDITING = "EDIT_MODE_CONTROLLED_EDITING", e.EDIT_MODE_STYLE = "EDIT_MODE_STYLE", e.EDIT_MODE_BGSWAP = "EDIT_MODE_BGSWAP", e.EDIT_MODE_PRODUCT_IMAGE = "EDIT_MODE_PRODUCT_IMAGE";
}
var ui;
{
	let e = ui ||= {};
	e.FOREGROUND = "FOREGROUND", e.BACKGROUND = "BACKGROUND", e.PROMPT = "PROMPT", e.SEMANTIC = "SEMANTIC", e.INTERACTIVE = "INTERACTIVE";
}
var di;
{
	let e = di ||= {};
	e.ASSET = "ASSET", e.STYLE = "STYLE";
}
var fi;
{
	let e = fi ||= {};
	e.INSERT = "INSERT", e.REMOVE = "REMOVE", e.REMOVE_STATIC = "REMOVE_STATIC", e.OUTPAINT = "OUTPAINT";
}
var pi;
{
	let e = pi ||= {};
	e.OPTIMIZED = "OPTIMIZED", e.LOSSLESS = "LOSSLESS";
}
var mi;
{
	let e = mi ||= {};
	e.CROP = "CROP", e.PAD = "PAD";
}
var hi;
{
	let e = hi ||= {};
	e.SUPERVISED_FINE_TUNING = "SUPERVISED_FINE_TUNING", e.PREFERENCE_TUNING = "PREFERENCE_TUNING", e.DISTILLATION = "DISTILLATION", e.REINFORCEMENT_TUNING = "REINFORCEMENT_TUNING";
}
var gi;
{
	let e = gi ||= {};
	e.STATE_UNSPECIFIED = "STATE_UNSPECIFIED", e.PROCESSING = "PROCESSING", e.ACTIVE = "ACTIVE", e.FAILED = "FAILED";
}
var _i;
{
	let e = _i ||= {};
	e.SOURCE_UNSPECIFIED = "SOURCE_UNSPECIFIED", e.UPLOADED = "UPLOADED", e.GENERATED = "GENERATED", e.REGISTERED = "REGISTERED";
}
var vi;
{
	let e = vi ||= {};
	e.TURN_COMPLETE_REASON_UNSPECIFIED = "TURN_COMPLETE_REASON_UNSPECIFIED", e.MALFORMED_FUNCTION_CALL = "MALFORMED_FUNCTION_CALL", e.RESPONSE_REJECTED = "RESPONSE_REJECTED", e.NEED_MORE_INPUT = "NEED_MORE_INPUT", e.PROHIBITED_INPUT_CONTENT = "PROHIBITED_INPUT_CONTENT", e.IMAGE_PROHIBITED_INPUT_CONTENT = "IMAGE_PROHIBITED_INPUT_CONTENT", e.INPUT_TEXT_CONTAIN_PROMINENT_PERSON_PROHIBITED = "INPUT_TEXT_CONTAIN_PROMINENT_PERSON_PROHIBITED", e.INPUT_IMAGE_CELEBRITY = "INPUT_IMAGE_CELEBRITY", e.INPUT_IMAGE_PHOTO_REALISTIC_CHILD_PROHIBITED = "INPUT_IMAGE_PHOTO_REALISTIC_CHILD_PROHIBITED", e.INPUT_TEXT_NCII_PROHIBITED = "INPUT_TEXT_NCII_PROHIBITED", e.INPUT_OTHER = "INPUT_OTHER", e.INPUT_IP_PROHIBITED = "INPUT_IP_PROHIBITED", e.BLOCKLIST = "BLOCKLIST", e.UNSAFE_PROMPT_FOR_IMAGE_GENERATION = "UNSAFE_PROMPT_FOR_IMAGE_GENERATION", e.GENERATED_IMAGE_SAFETY = "GENERATED_IMAGE_SAFETY", e.GENERATED_CONTENT_SAFETY = "GENERATED_CONTENT_SAFETY", e.GENERATED_AUDIO_SAFETY = "GENERATED_AUDIO_SAFETY", e.GENERATED_VIDEO_SAFETY = "GENERATED_VIDEO_SAFETY", e.GENERATED_CONTENT_PROHIBITED = "GENERATED_CONTENT_PROHIBITED", e.GENERATED_CONTENT_BLOCKLIST = "GENERATED_CONTENT_BLOCKLIST", e.GENERATED_IMAGE_PROHIBITED = "GENERATED_IMAGE_PROHIBITED", e.GENERATED_IMAGE_CELEBRITY = "GENERATED_IMAGE_CELEBRITY", e.GENERATED_IMAGE_PROMINENT_PEOPLE_DETECTED_BY_REWRITER = "GENERATED_IMAGE_PROMINENT_PEOPLE_DETECTED_BY_REWRITER", e.GENERATED_IMAGE_IDENTIFIABLE_PEOPLE = "GENERATED_IMAGE_IDENTIFIABLE_PEOPLE", e.GENERATED_IMAGE_MINORS = "GENERATED_IMAGE_MINORS", e.OUTPUT_IMAGE_IP_PROHIBITED = "OUTPUT_IMAGE_IP_PROHIBITED", e.GENERATED_OTHER = "GENERATED_OTHER", e.MAX_REGENERATION_REACHED = "MAX_REGENERATION_REACHED";
}
var yi;
{
	let e = yi ||= {};
	e.INTERACTION_STATUS_UNSPECIFIED = "INTERACTION_STATUS_UNSPECIFIED", e.IN_PROGRESS = "IN_PROGRESS", e.REQUIRES_ACTION = "REQUIRES_ACTION", e.IDLE = "IDLE";
}
var bi;
{
	let e = bi ||= {};
	e.VAD_SIGNAL_TYPE_UNSPECIFIED = "VAD_SIGNAL_TYPE_UNSPECIFIED", e.VAD_SIGNAL_TYPE_SOS = "VAD_SIGNAL_TYPE_SOS", e.VAD_SIGNAL_TYPE_EOS = "VAD_SIGNAL_TYPE_EOS";
}
var xi;
{
	let e = xi ||= {};
	e.TYPE_UNSPECIFIED = "TYPE_UNSPECIFIED", e.ACTIVITY_START = "ACTIVITY_START", e.ACTIVITY_END = "ACTIVITY_END";
}
var Si;
{
	let e = Si ||= {};
	e.START_SENSITIVITY_UNSPECIFIED = "START_SENSITIVITY_UNSPECIFIED", e.START_SENSITIVITY_HIGH = "START_SENSITIVITY_HIGH", e.START_SENSITIVITY_LOW = "START_SENSITIVITY_LOW";
}
var Ci;
{
	let e = Ci ||= {};
	e.END_SENSITIVITY_UNSPECIFIED = "END_SENSITIVITY_UNSPECIFIED", e.END_SENSITIVITY_HIGH = "END_SENSITIVITY_HIGH", e.END_SENSITIVITY_LOW = "END_SENSITIVITY_LOW";
}
var wi;
{
	let e = wi ||= {};
	e.ACTIVITY_HANDLING_UNSPECIFIED = "ACTIVITY_HANDLING_UNSPECIFIED", e.START_OF_ACTIVITY_INTERRUPTS = "START_OF_ACTIVITY_INTERRUPTS", e.NO_INTERRUPTION = "NO_INTERRUPTION";
}
var Ti;
{
	let e = Ti ||= {};
	e.TURN_COVERAGE_UNSPECIFIED = "TURN_COVERAGE_UNSPECIFIED", e.TURN_INCLUDES_ONLY_ACTIVITY = "TURN_INCLUDES_ONLY_ACTIVITY", e.TURN_INCLUDES_ALL_INPUT = "TURN_INCLUDES_ALL_INPUT", e.TURN_INCLUDES_AUDIO_ACTIVITY_AND_ALL_VIDEO = "TURN_INCLUDES_AUDIO_ACTIVITY_AND_ALL_VIDEO";
}
var Ei;
{
	let e = Ei ||= {};
	e.SCALE_UNSPECIFIED = "SCALE_UNSPECIFIED", e.C_MAJOR_A_MINOR = "C_MAJOR_A_MINOR", e.D_FLAT_MAJOR_B_FLAT_MINOR = "D_FLAT_MAJOR_B_FLAT_MINOR", e.D_MAJOR_B_MINOR = "D_MAJOR_B_MINOR", e.E_FLAT_MAJOR_C_MINOR = "E_FLAT_MAJOR_C_MINOR", e.E_MAJOR_D_FLAT_MINOR = "E_MAJOR_D_FLAT_MINOR", e.F_MAJOR_D_MINOR = "F_MAJOR_D_MINOR", e.G_FLAT_MAJOR_E_FLAT_MINOR = "G_FLAT_MAJOR_E_FLAT_MINOR", e.G_MAJOR_E_MINOR = "G_MAJOR_E_MINOR", e.A_FLAT_MAJOR_F_MINOR = "A_FLAT_MAJOR_F_MINOR", e.A_MAJOR_G_FLAT_MINOR = "A_MAJOR_G_FLAT_MINOR", e.B_FLAT_MAJOR_G_MINOR = "B_FLAT_MAJOR_G_MINOR", e.B_MAJOR_A_FLAT_MINOR = "B_MAJOR_A_FLAT_MINOR";
}
var ea;
{
	let e = ea ||= {};
	e.MUSIC_GENERATION_MODE_UNSPECIFIED = "MUSIC_GENERATION_MODE_UNSPECIFIED", e.QUALITY = "QUALITY", e.DIVERSITY = "DIVERSITY", e.VOCALIZATION = "VOCALIZATION";
}
var ta;
{
	let e = ta ||= {};
	e.PLAYBACK_CONTROL_UNSPECIFIED = "PLAYBACK_CONTROL_UNSPECIFIED", e.PLAY = "PLAY", e.PAUSE = "PAUSE", e.STOP = "STOP", e.RESET_CONTEXT = "RESET_CONTEXT";
}
var na = class {
	constructor(e) {
		let t = {};
		for (let n of e.headers.entries()) t[n[0]] = n[1];
		this.headers = t, this.responseInternal = e;
	}
	json() {
		return this.responseInternal.json();
	}
}, ra = class {}, ia = class {}, aa = class {
	get text() {
		if (this.candidates?.[0]?.content?.parts?.length === 0) return;
		this.candidates && this.candidates.length > 1 && console.warn("there are multiple candidates in the response, returning text from the first one.");
		let e = "", t = !1, n = [];
		for (let r of this.candidates?.[0]?.content?.parts ?? []) {
			for (let [e, t] of Object.entries(r)) e !== "text" && e !== "thought" && e !== "thoughtSignature" && (t !== null || t !== void 0) && n.push(e);
			if (typeof r.text == "string") {
				if (typeof r.thought == "boolean" && r.thought) continue;
				t = !0, e += r.text;
			}
		}
		return n.length > 0 && console.warn(`there are non-text parts ${n} in the response, returning concatenation of all text parts. Please refer to the non text parts for a full response from model.`), t ? e : void 0;
	}
	get data() {
		if (this.candidates?.[0]?.content?.parts?.length === 0) return;
		this.candidates && this.candidates.length > 1 && console.warn("there are multiple candidates in the response, returning data from the first one.");
		let e = "", t = [];
		for (let n of this.candidates?.[0]?.content?.parts ?? []) {
			for (let [e, r] of Object.entries(n)) e !== "inlineData" && (r !== null || r !== void 0) && t.push(e);
			n.inlineData && typeof n.inlineData.data == "string" && (e += atob(n.inlineData.data));
		}
		return t.length > 0 && console.warn(`there are non-data parts ${t} in the response, returning concatenation of all data parts. Please refer to the non data parts for a full response from model.`), e.length > 0 ? btoa(e) : void 0;
	}
	get functionCalls() {
		if (this.candidates?.[0]?.content?.parts?.length === 0) return;
		this.candidates && this.candidates.length > 1 && console.warn("there are multiple candidates in the response, returning function calls from the first one.");
		let e = (this.candidates?.[0]?.content?.parts)?.filter((e) => e.functionCall).map((e) => e.functionCall).filter((e) => e !== void 0);
		if (e?.length !== 0) return e;
	}
	get executableCode() {
		if (this.candidates?.[0]?.content?.parts?.length === 0) return;
		this.candidates && this.candidates.length > 1 && console.warn("there are multiple candidates in the response, returning executable code from the first one.");
		let e = (this.candidates?.[0]?.content?.parts)?.filter((e) => e.executableCode).map((e) => e.executableCode).filter((e) => e !== void 0);
		if (e?.length !== 0) return e?.[0]?.code;
	}
	get codeExecutionResult() {
		if (this.candidates?.[0]?.content?.parts?.length === 0) return;
		this.candidates && this.candidates.length > 1 && console.warn("there are multiple candidates in the response, returning code execution result from the first one.");
		let e = (this.candidates?.[0]?.content?.parts)?.filter((e) => e.codeExecutionResult).map((e) => e.codeExecutionResult).filter((e) => e !== void 0);
		if (e?.length !== 0) return e?.[0]?.output;
	}
	get initialPromptTokenCount() {
		if (this.usageMetadata) return this.usageMetadata._initialPromptTokenCount ?? this.usageMetadata.promptTokenCount;
	}
}, oa = class {}, sa = class {}, ca = class {}, la = class {}, ua = class {}, da = class {}, fa = class {}, pa = class {}, ma = class {}, ha = class {}, ga = class e {
	_fromAPIResponse({ apiResponse: t, _isVertexAI: n }) {
		let r = new e(), i, a = t;
		return i = n ? pt(a) : ft(a), Object.assign(r, i), r;
	}
}, _a = class {}, va = class {}, ya = class {}, ba = class {}, xa = class {}, Sa = class {}, Ca = class {}, wa = class {}, Ta = class e {
	_fromAPIResponse({ apiResponse: t, _isVertexAI: n }) {
		let r = new e(), i = vt(t);
		return Object.assign(r, i), r;
	}
}, Ea = class {}, eo = class {}, to = class {}, no = class {}, ro = class {}, io = class {
	get text() {
		let e = "", t = !1, n = [];
		for (let r of this.serverContent?.modelTurn?.parts ?? []) {
			for (let [e, t] of Object.entries(r)) e !== "text" && e !== "thought" && t !== null && n.push(e);
			if (typeof r.text == "string") {
				if (typeof r.thought == "boolean" && r.thought) continue;
				t = !0, e += r.text;
			}
		}
		return n.length > 0 && console.warn(`there are non-text parts ${n} in the response, returning concatenation of all text parts. Please refer to the non text parts for a full response from model.`), t ? e : void 0;
	}
	get data() {
		let e = "", t = [];
		for (let n of this.serverContent?.modelTurn?.parts ?? []) {
			for (let [e, r] of Object.entries(n)) e !== "inlineData" && r !== null && t.push(e);
			n.inlineData && typeof n.inlineData.data == "string" && (e += atob(n.inlineData.data));
		}
		return t.length > 0 && console.warn(`there are non-data parts ${t} in the response, returning concatenation of all data parts. Please refer to the non data parts for a full response from model.`), e.length > 0 ? btoa(e) : void 0;
	}
}, ao = class {
	get audioChunk() {
		if (this.serverContent && this.serverContent.audioChunks && this.serverContent.audioChunks.length > 0) return this.serverContent.audioChunks[0];
	}
}, oo = class e {
	_fromAPIResponse({ apiResponse: t, _isVertexAI: n }) {
		let r = new e(), i = bt(t);
		return Object.assign(r, i), r;
	}
};
function P(e, t) {
	if (!t || typeof t != "string") throw Error("model is required and must be a string");
	if (t.includes("..") || t.includes("?") || t.includes("&")) throw Error("invalid model parameter");
	if (e.isVertexAI()) {
		if (t.startsWith("publishers/") || t.startsWith("projects/") || t.startsWith("models/")) return t;
		if (t.indexOf("/") >= 0) {
			let e = t.split("/", 2);
			return `publishers/${e[0]}/models/${e[1]}`;
		}
		return `publishers/google/models/${t}`;
	}
	return t.startsWith("models/") || t.startsWith("tunedModels/") ? t : `models/${t}`;
}
function so(e, t) {
	let n = P(e, t);
	return n ? n.startsWith("publishers/") && e.isVertexAI() ? `projects/${e.getProject()}/locations/${e.getLocation()}/${n}` : n.startsWith("models/") && e.isVertexAI() ? `projects/${e.getProject()}/locations/${e.getLocation()}/publishers/google/${n}` : n : "";
}
function co(e) {
	return Array.isArray(e) ? e.map((e) => lo(e)) : [lo(e)];
}
function lo(e) {
	if (typeof e == "object" && e) return e;
	throw Error(`Could not parse input as Blob. Unsupported blob type: ${typeof e}`);
}
function uo(e) {
	let t = lo(e);
	if (t.mimeType && t.mimeType.startsWith("image/")) return t;
	throw Error(`Unsupported mime type: ${t.mimeType}`);
}
function fo(e) {
	let t = lo(e);
	if (t.mimeType && t.mimeType.startsWith("audio/")) return t;
	throw Error(`Unsupported mime type: ${t.mimeType}`);
}
function po(e) {
	if (e == null) throw Error("PartUnion is required");
	if (typeof e == "object") return e;
	if (typeof e == "string") return { text: e };
	throw Error(`Unsupported part type: ${typeof e}`);
}
function mo(e) {
	if (e == null || Array.isArray(e) && e.length === 0) throw Error("PartListUnion is required");
	return Array.isArray(e) ? e.map((e) => po(e)) : [po(e)];
}
function ho(e) {
	return typeof e == "object" && !!e && "parts" in e && Array.isArray(e.parts);
}
function go(e) {
	return typeof e == "object" && !!e && "functionCall" in e;
}
function _o(e) {
	return typeof e == "object" && !!e && "functionResponse" in e;
}
function F(e) {
	if (e == null) throw Error("ContentUnion is required");
	return ho(e) ? e : {
		role: "user",
		parts: mo(e)
	};
}
function vo(e, t) {
	if (!t) return [];
	if (e.isVertexAI() && Array.isArray(t)) return t.flatMap((e) => {
		let t = F(e);
		return t.parts && t.parts.length > 0 && t.parts[0].text !== void 0 ? [t.parts[0].text] : [];
	});
	if (e.isVertexAI()) {
		let e = F(t);
		return e.parts && e.parts.length > 0 && e.parts[0].text !== void 0 ? [e.parts[0].text] : [];
	}
	return Array.isArray(t) ? t.map((e) => F(e)) : [F(t)];
}
function I(e) {
	if (e == null || Array.isArray(e) && e.length === 0) throw Error("contents are required");
	if (!Array.isArray(e)) {
		if (go(e) || _o(e)) throw Error("To specify functionCall or functionResponse parts, please wrap them in a Content object, specifying the role for them");
		return [F(e)];
	}
	let t = [], n = [], r = ho(e[0]);
	for (let i of e) {
		let e = ho(i);
		if (e != r) throw Error("Mixing Content and Parts is not supported, please group the parts into a the appropriate Content objects and specify the roles for them");
		if (e) t.push(i);
		else if (go(i) || _o(i)) throw Error("To specify functionCall or functionResponse parts, please wrap them, and any other parts, in Content objects as appropriate, specifying the role for them");
		else n.push(i);
	}
	return r || t.push({
		role: "user",
		parts: mo(n)
	}), t;
}
function yo(e, t) {
	e.includes("null") && (t.nullable = !0);
	let n = e.filter((e) => e !== "null");
	if (n.length === 1) t.type = Object.values(on).includes(n[0].toUpperCase()) ? n[0].toUpperCase() : on.TYPE_UNSPECIFIED;
	else {
		t.anyOf = [];
		for (let e of n) t.anyOf.push({ type: Object.values(on).includes(e.toUpperCase()) ? e.toUpperCase() : on.TYPE_UNSPECIFIED });
	}
}
function bo(e) {
	let t = {}, n = ["items"], r = ["anyOf"], i = ["properties"];
	if (e.type && e.anyOf) throw Error("type and anyOf cannot be both populated.");
	let a = e.anyOf;
	a != null && a.length == 2 && (a[0].type === "null" ? (t.nullable = !0, e = a[1]) : a[1].type === "null" && (t.nullable = !0, e = a[0])), e.type instanceof Array && yo(e.type, t);
	for (let [a, o] of Object.entries(e)) if (o != null) {
		if (a == "type") {
			if (o === "null") throw Error("type: null can not be the only possible type for the field.");
			if (o instanceof Array) continue;
			t.type = Object.values(on).includes(o.toUpperCase()) ? o.toUpperCase() : on.TYPE_UNSPECIFIED;
		} else if (n.includes(a)) t[a] = bo(o);
		else if (r.includes(a)) {
			let e = [];
			for (let n of o) n.type == "null" ? t.nullable = !0 : e.push(bo(n));
			t[a] = e;
		} else if (i.includes(a)) {
			let e = {};
			for (let [t, n] of Object.entries(o)) e[t] = bo(n);
			t[a] = e;
		} else {
			if (a === "additionalProperties") continue;
			t[a] = o;
		}
	}
	return t;
}
function xo(e) {
	return bo(e);
}
function So(e) {
	return e;
}
function Co(e) {
	if (typeof e == "object") return e;
	if (typeof e == "string") return { voiceConfig: { prebuiltVoiceConfig: { voiceName: e } } };
	throw Error(`Unsupported speechConfig type: ${typeof e}`);
}
function wo(e) {
	if ("multiSpeakerVoiceConfig" in e) throw Error("multiSpeakerVoiceConfig is not supported in the live API.");
	return e;
}
function To(e) {
	if (e.functionDeclarations) for (let t of e.functionDeclarations) t.parameters && (Object.keys(t.parameters).includes("$schema") ? t.parametersJsonSchema || (t.parametersJsonSchema = t.parameters, delete t.parameters) : t.parameters = bo(t.parameters)), t.response && (Object.keys(t.response).includes("$schema") ? t.responseJsonSchema || (t.responseJsonSchema = t.response, delete t.response) : t.response = bo(t.response));
	return e;
}
function Eo(e) {
	if (e == null) throw Error("tools is required");
	if (!Array.isArray(e)) throw Error("tools is required and must be an array of Tools");
	let t = [];
	for (let n of e) t.push(n);
	return t;
}
function es(e, t, n, r = 1) {
	let i = !t.startsWith(`${n}/`) && t.split("/").length === r;
	return e.isVertexAI() ? t.startsWith("projects/") ? t : t.startsWith("locations/") ? `projects/${e.getProject()}/${t}` : t.startsWith(`${n}/`) ? `projects/${e.getProject()}/locations/${e.getLocation()}/${t}` : i ? `projects/${e.getProject()}/locations/${e.getLocation()}/${n}/${t}` : t : i ? `${n}/${t}` : t;
}
function ts(e, t) {
	if (typeof t != "string") throw Error("name must be a string");
	return es(e, t, "cachedContents");
}
function ns(e) {
	switch (e) {
		case "STATE_UNSPECIFIED": return "JOB_STATE_UNSPECIFIED";
		case "CREATING": return "JOB_STATE_RUNNING";
		case "ACTIVE": return "JOB_STATE_SUCCEEDED";
		case "FAILED": return "JOB_STATE_FAILED";
		default: return e;
	}
}
function rs(e) {
	return ut(e);
}
function is(e) {
	let t;
	if (typeof e == "object" && e && "name" in e && (t = e.name), !(typeof e == "object" && e && "uri" in e && (t = e.uri) === void 0) && !(typeof e == "object" && e && "video" in e && (t = e.video?.uri) === void 0)) {
		if (typeof e == "string" && (t = e), t === void 0) throw Error("Could not extract file name from the provided input.");
		if (t.startsWith("https://")) {
			let e = t.split("files/")[1].match(/[a-z0-9]+/);
			if (e === null) throw Error(`Could not extract file name from URI ${t}`);
			t = e[0];
		} else t.startsWith("files/") && (t = t.split("files/")[1]);
		return t;
	}
}
function as(e, t) {
	return e.isVertexAI() ? t ? "publishers/google/models" : "models" : t ? "models" : "tunedModels";
}
function os(e) {
	for (let t of [
		"models",
		"tunedModels",
		"publisherModels"
	]) if (ss(e, t)) return e[t];
	return [];
}
function ss(e, t) {
	return typeof e == "object" && !!e && t in e;
}
function cs(e, t = {}) {
	let n = e, r = {
		name: n.name,
		description: n.description,
		parametersJsonSchema: n.inputSchema
	};
	return n.outputSchema && (r.responseJsonSchema = n.outputSchema), t.behavior && (r.behavior = t.behavior), { functionDeclarations: [r] };
}
function ls(e, t = {}) {
	let n = [], r = /* @__PURE__ */ new Set();
	for (let i of e) {
		let e = i.name;
		if (r.has(e)) throw Error(`Duplicate function name ${e} found in MCP tools. Please ensure function names are unique.`);
		r.add(e);
		let a = cs(i, t);
		a.functionDeclarations && n.push(...a.functionDeclarations);
	}
	return { functionDeclarations: n };
}
function us(e, t) {
	let n;
	if (typeof t == "string") {
		if (e.isVertexAI()) {
			if (t.startsWith("gs://")) n = {
				format: "jsonl",
				gcsUri: [t]
			};
			else if (t.startsWith("bq://")) n = {
				format: "bigquery",
				bigqueryUri: t
			};
			else if (/^projects\/[^/]+\/locations\/[^/]+\/datasets\/[^/]+$/.test(t)) n = {
				format: "vertex-dataset",
				vertexDatasetName: t
			};
			else throw Error(`Unsupported string source for Vertex AI: ${t}`);
		} else if (t.startsWith("files/")) n = { fileName: t };
		else throw Error(`Unsupported string source for Gemini API: ${t}`);
	} else if (Array.isArray(t)) {
		if (e.isVertexAI()) throw Error("InlinedRequest[] is not supported in Vertex AI.");
		n = { inlinedRequests: t };
	} else n = t;
	let r = [
		n.gcsUri,
		n.bigqueryUri,
		n.vertexDatasetName
	].filter(Boolean).length, i = [n.inlinedRequests, n.fileName].filter(Boolean).length;
	if (e.isVertexAI()) {
		if (i > 0 || r !== 1) throw Error("Exactly one of `gcsUri`, `bigqueryUri`, or `vertexDatasetName` must be set for Vertex AI.");
	} else if (r > 0 || i !== 1) throw Error("Exactly one of `inlinedRequests`, `fileName`, must be set for Gemini API.");
	return n;
}
function ds(e) {
	if (typeof e != "string") return e;
	let t = e;
	if (t.startsWith("gs://")) return {
		format: "jsonl",
		gcsUri: t
	};
	if (t.startsWith("bq://")) return {
		format: "bigquery",
		bigqueryUri: t
	};
	throw Error(`Unsupported destination: ${t}`);
}
function fs(e) {
	if (typeof e != "object" || !e) return {};
	let t = e, n = t.inlinedResponses;
	if (typeof n != "object" || !n) return e;
	let r = n.inlinedResponses;
	if (!Array.isArray(r) || r.length === 0) return e;
	let i = !1;
	for (let e of r) {
		if (typeof e != "object" || !e) continue;
		let t = e.response;
		if (typeof t == "object" && t && t.embedding !== void 0) {
			i = !0;
			break;
		}
	}
	return i && (t.inlinedEmbedContentResponses = t.inlinedResponses, delete t.inlinedResponses), e;
}
function ps(e, t) {
	let n = t;
	if (!e.isVertexAI()) {
		if (/batches\/[^/]+$/.test(n)) return n.split("/").pop();
		throw Error(`Invalid batch job name: ${n}.`);
	}
	if (/^projects\/[^/]+\/locations\/[^/]+\/batchPredictionJobs\/[^/]+$/.test(n)) return n.split("/").pop();
	if (/^\d+$/.test(n)) return n;
	throw Error(`Invalid batch job name: ${n}.`);
}
function ms(e) {
	let t = e;
	return t === "BATCH_STATE_UNSPECIFIED" ? "JOB_STATE_UNSPECIFIED" : t === "BATCH_STATE_PENDING" ? "JOB_STATE_PENDING" : t === "BATCH_STATE_RUNNING" ? "JOB_STATE_RUNNING" : t === "BATCH_STATE_SUCCEEDED" ? "JOB_STATE_SUCCEEDED" : t === "BATCH_STATE_FAILED" ? "JOB_STATE_FAILED" : t === "BATCH_STATE_CANCELLED" ? "JOB_STATE_CANCELLED" : t === "BATCH_STATE_EXPIRED" ? "JOB_STATE_EXPIRED" : t;
}
function hs(e) {
	let t = e.split("/").pop() ?? e;
	return t.includes("gemini") || t.includes("maas");
}
function gs(e) {
	return (e.split("/").pop() ?? e).includes("maas");
}
function _s(e) {
	let t = e.split("/").pop() ?? e;
	return t.includes("gemini") && !t.startsWith("gemini-embedding-001") && !t.startsWith("gemini-embedding-exp");
}
function vs(e, t) {
	if (_s(e) || gs(e)) return I(t);
	if (t == null || Array.isArray(t) && t.length === 0) throw Error("contents are required");
	return Array.isArray(t) ? t.map((e) => F(e)) : [F(t)];
}
function ys(e) {
	let t = {}, n = N(e, ["apiKey"]);
	if (n != null && M(t, ["apiKey"], n), N(e, ["apiKeyConfig"]) !== void 0) throw Error("apiKeyConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["authType"]) !== void 0) throw Error("authType parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["googleServiceAccountConfig"]) !== void 0) throw Error("googleServiceAccountConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["httpBasicAuthConfig"]) !== void 0) throw Error("httpBasicAuthConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["oauthConfig"]) !== void 0) throw Error("oauthConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["oidcConfig"]) !== void 0) throw Error("oidcConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function bs(e) {
	let t = {}, n = N(e, ["responsesFile"]);
	n != null && M(t, ["fileName"], n);
	let r = N(e, ["inlinedResponses", "inlinedResponses"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => tl(e))), M(t, ["inlinedResponses"], e);
	}
	let i = N(e, ["inlinedEmbedContentResponses", "inlinedResponses"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["inlinedEmbedContentResponses"], e);
	}
	return t;
}
function xs(e) {
	let t = {}, n = N(e, ["predictionsFormat"]);
	n != null && M(t, ["format"], n);
	let r = N(e, ["gcsDestination", "outputUriPrefix"]);
	r != null && M(t, ["gcsUri"], r);
	let i = N(e, ["bigqueryDestination", "outputUri"]);
	i != null && M(t, ["bigqueryUri"], i);
	let a = N(e, ["vertexMultimodalDatasetDestination"]);
	return a != null && M(t, ["vertexDataset"], fl(a)), t;
}
function Ss(e) {
	let t = {}, n = N(e, ["format"]);
	n != null && M(t, ["predictionsFormat"], n);
	let r = N(e, ["gcsUri"]);
	r != null && M(t, ["gcsDestination", "outputUriPrefix"], r);
	let i = N(e, ["bigqueryUri"]);
	i != null && M(t, ["bigqueryDestination", "outputUri"], i);
	let a = N(e, ["vertexDataset"]);
	if (a != null && M(t, ["vertexMultimodalDatasetDestination"], pl(a)), N(e, ["fileName"]) !== void 0) throw Error("fileName parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	if (N(e, ["inlinedResponses"]) !== void 0) throw Error("inlinedResponses parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	if (N(e, ["inlinedEmbedContentResponses"]) !== void 0) throw Error("inlinedEmbedContentResponses parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return t;
}
function Cs(e) {
	let t = {}, n = N(e, ["name"]);
	n != null && M(t, ["name"], n);
	let r = N(e, ["metadata", "displayName"]);
	r != null && M(t, ["displayName"], r);
	let i = N(e, ["metadata", "state"]);
	i != null && M(t, ["state"], ms(i));
	let a = N(e, ["metadata", "createTime"]);
	a != null && M(t, ["createTime"], a);
	let o = N(e, ["metadata", "endTime"]);
	o != null && M(t, ["endTime"], o);
	let s = N(e, ["metadata", "updateTime"]);
	s != null && M(t, ["updateTime"], s);
	let c = N(e, ["metadata", "model"]);
	c != null && M(t, ["model"], c);
	let l = N(e, ["metadata", "output"]);
	return l != null && M(t, ["dest"], bs(fs(l))), t;
}
function ws(e) {
	let t = {}, n = N(e, ["name"]);
	n != null && M(t, ["name"], n);
	let r = N(e, ["displayName"]);
	r != null && M(t, ["displayName"], r);
	let i = N(e, ["state"]);
	i != null && M(t, ["state"], ms(i));
	let a = N(e, ["error"]);
	a != null && M(t, ["error"], a);
	let o = N(e, ["createTime"]);
	o != null && M(t, ["createTime"], o);
	let s = N(e, ["startTime"]);
	s != null && M(t, ["startTime"], s);
	let c = N(e, ["endTime"]);
	c != null && M(t, ["endTime"], c);
	let l = N(e, ["updateTime"]);
	l != null && M(t, ["updateTime"], l);
	let u = N(e, ["model"]);
	u != null && M(t, ["model"], u);
	let d = N(e, ["inputConfig"]);
	d != null && M(t, ["src"], Ts(d));
	let f = N(e, ["outputConfig"]);
	f != null && M(t, ["dest"], xs(fs(f)));
	let p = N(e, ["outputInfo"]);
	p != null && M(t, ["outputInfo"], p);
	let m = N(e, ["completionStats"]);
	return m != null && M(t, ["completionStats"], m), t;
}
function Ts(e) {
	let t = {}, n = N(e, ["instancesFormat"]);
	n != null && M(t, ["format"], n);
	let r = N(e, ["gcsSource", "uris"]);
	r != null && M(t, ["gcsUri"], r);
	let i = N(e, ["bigquerySource", "inputUri"]);
	i != null && M(t, ["bigqueryUri"], i);
	let a = N(e, ["vertexMultimodalDatasetSource", "datasetName"]);
	return a != null && M(t, ["vertexDatasetName"], a), t;
}
function Es(e, t) {
	let n = {};
	if (N(t, ["format"]) !== void 0) throw Error("format parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(t, ["gcsUri"]) !== void 0) throw Error("gcsUri parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(t, ["bigqueryUri"]) !== void 0) throw Error("bigqueryUri parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(t, ["vertexDatasetName"]) !== void 0) throw Error("vertexDatasetName parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let r = N(t, ["fileName"]);
	r != null && M(n, ["fileName"], r);
	let i = N(t, ["inlinedRequests"]);
	if (i != null) {
		let t = i;
		Array.isArray(t) && (t = t.map((t) => el(e, t))), M(n, ["requests", "requests"], t);
	}
	return n;
}
function ec(e) {
	let t = {}, n = N(e, ["format"]);
	n != null && M(t, ["instancesFormat"], n);
	let r = N(e, ["gcsUri"]);
	r != null && M(t, ["gcsSource", "uris"], r);
	let i = N(e, ["bigqueryUri"]);
	i != null && M(t, ["bigquerySource", "inputUri"], i);
	let a = N(e, ["vertexDatasetName"]);
	if (a != null && M(t, ["vertexMultimodalDatasetSource", "datasetName"], a), N(e, ["fileName"]) !== void 0) throw Error("fileName parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	if (N(e, ["inlinedRequests"]) !== void 0) throw Error("inlinedRequests parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return t;
}
function tc(e, t) {
	let n = {}, r = N(t, ["name"]);
	return r != null && M(n, ["_url", "name"], ps(e, r)), n;
}
function nc(e, t) {
	let n = {}, r = N(t, ["name"]);
	return r != null && M(n, ["_url", "name"], ps(e, r)), n;
}
function rc(e) {
	let t = {}, n = N(e, ["content"]);
	n != null && M(t, ["content"], n);
	let r = N(e, ["citationMetadata"]);
	r != null && M(t, ["citationMetadata"], ic(r));
	let i = N(e, ["finishMessage"]);
	i != null && M(t, ["finishMessage"], i);
	let a = N(e, ["tokenCount"]);
	a != null && M(t, ["tokenCount"], a);
	let o = N(e, ["finishReason"]);
	o != null && M(t, ["finishReason"], o);
	let s = N(e, ["groundingMetadata"]);
	s != null && M(t, ["groundingMetadata"], s);
	let c = N(e, ["avgLogprobs"]);
	c != null && M(t, ["avgLogprobs"], c);
	let l = N(e, ["index"]);
	l != null && M(t, ["index"], l);
	let u = N(e, ["logprobsResult"]);
	u != null && M(t, ["logprobsResult"], u);
	let d = N(e, ["safetyRatings"]);
	if (d != null) {
		let e = d;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["safetyRatings"], e);
	}
	let f = N(e, ["urlContextMetadata"]);
	f != null && M(t, ["urlContextMetadata"], f);
	let p = N(e, ["continuationToken"]);
	return p != null && M(t, ["continuationToken"], p), t;
}
function ic(e) {
	let t = {}, n = N(e, ["citationSources"]);
	if (n != null) {
		let e = n;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["citations"], e);
	}
	return t;
}
function ac(e) {
	let t = {}, n = N(e, ["parts"]);
	if (n != null) {
		let e = n;
		Array.isArray(e) && (e = e.map((e) => cl(e))), M(t, ["parts"], e);
	}
	let r = N(e, ["role"]);
	return r != null && M(t, ["role"], r), t;
}
function oc(e, t) {
	let n = {}, r = N(e, ["displayName"]);
	if (t !== void 0 && r != null && M(t, ["batch", "displayName"], r), N(e, ["dest"]) !== void 0) throw Error("dest parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let i = N(e, ["webhookConfig"]);
	return t !== void 0 && i != null && M(t, ["batch", "webhookConfig"], i), n;
}
function sc(e, t) {
	let n = {}, r = N(e, ["displayName"]);
	t !== void 0 && r != null && M(t, ["displayName"], r);
	let i = N(e, ["dest"]);
	if (t !== void 0 && i != null && M(t, ["outputConfig"], Ss(ds(i))), N(e, ["webhookConfig"]) !== void 0) throw Error("webhookConfig parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return n;
}
function cc(e, t) {
	let n = {}, r = N(t, ["model"]);
	r != null && M(n, ["_url", "model"], P(e, r));
	let i = N(t, ["src"]);
	i != null && M(n, ["batch", "inputConfig"], Es(e, us(e, i)));
	let a = N(t, ["config"]);
	return a != null && oc(a, n), n;
}
function lc(e, t) {
	let n = {}, r = N(t, ["model"]);
	r != null && M(n, ["model"], P(e, r));
	let i = N(t, ["src"]);
	i != null && M(n, ["inputConfig"], ec(us(e, i)));
	let a = N(t, ["config"]);
	return a != null && sc(a, n), n;
}
function uc(e, t) {
	let n = {}, r = N(t, ["model"]);
	r != null && M(n, ["_url", "model"], P(e, r));
	let i = N(t, ["src"]);
	i != null && M(n, ["batch", "inputConfig"], _c(e, i));
	let a = N(t, ["config"]);
	return a != null && function(e, t) {
		let n = {}, r = N(e, ["displayName"]);
		return t !== void 0 && r != null && M(t, ["batch", "displayName"], r), n;
	}(a, n), n;
}
function dc(e, t) {
	let n = {}, r = N(t, ["name"]);
	return r != null && M(n, ["_url", "name"], ps(e, r)), n;
}
function fc(e, t) {
	let n = {}, r = N(t, ["name"]);
	return r != null && M(n, ["_url", "name"], ps(e, r)), n;
}
function pc(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["name"]);
	r != null && M(t, ["name"], r);
	let i = N(e, ["done"]);
	i != null && M(t, ["done"], i);
	let a = N(e, ["error"]);
	return a != null && M(t, ["error"], a), t;
}
function mc(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["name"]);
	r != null && M(t, ["name"], r);
	let i = N(e, ["done"]);
	i != null && M(t, ["done"], i);
	let a = N(e, ["error"]);
	return a != null && M(t, ["error"], a), t;
}
function hc(e, t) {
	let n = {}, r = N(t, ["contents"]);
	if (r != null) {
		let t = vo(e, r);
		Array.isArray(t) && (t = t.map((e) => e)), M(n, [
			"requests[]",
			"request",
			"content"
		], t);
	}
	let i = N(t, ["config"]);
	return i != null && (M(n, ["_self"], gc(i, n)), ct(n, { "requests[].*": "requests[].request.*" })), n;
}
function gc(e, t) {
	let n = {}, r = N(e, ["taskType"]);
	t !== void 0 && r != null && M(t, ["requests[]", "taskType"], r);
	let i = N(e, ["title"]);
	t !== void 0 && i != null && M(t, ["requests[]", "title"], i);
	let a = N(e, ["outputDimensionality"]);
	if (t !== void 0 && a != null && M(t, ["requests[]", "outputDimensionality"], a), N(e, ["mimeType"]) !== void 0) throw Error("mimeType parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["autoTruncate"]) !== void 0) throw Error("autoTruncate parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["documentOcr"]) !== void 0) throw Error("documentOcr parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["audioTrackExtraction"]) !== void 0) throw Error("audioTrackExtraction parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return n;
}
function _c(e, t) {
	let n = {}, r = N(t, ["fileName"]);
	r != null && M(n, ["file_name"], r);
	let i = N(t, ["inlinedRequests"]);
	return i != null && M(n, ["requests"], hc(e, i)), n;
}
function vc(e) {
	let t = {}, n = N(e, ["args"]);
	n != null && M(t, ["args"], n);
	let r = N(e, ["id"]);
	r != null && M(t, ["id"], r);
	let i = N(e, ["name"]);
	if (i != null && M(t, ["name"], i), N(e, ["partialArgs"]) !== void 0) throw Error("partialArgs parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["willContinue"]) !== void 0) throw Error("willContinue parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function yc(e) {
	let t = {}, n = N(e, ["allowedFunctionNames"]);
	n != null && M(t, ["allowedFunctionNames"], n);
	let r = N(e, ["mode"]);
	if (r != null && M(t, ["mode"], r), N(e, ["streamFunctionCallArguments"]) !== void 0) throw Error("streamFunctionCallArguments parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function bc(e, t, n) {
	let r = {}, i = N(t, ["serviceTier"]);
	n !== void 0 && i != null && M(n, ["serviceTier"], i);
	let a = N(t, ["systemInstruction"]);
	n !== void 0 && a != null && M(n, ["systemInstruction"], ac(F(a)));
	let o = N(t, ["temperature"]);
	o != null && M(r, ["temperature"], o);
	let s = N(t, ["topP"]);
	s != null && M(r, ["topP"], s);
	let c = N(t, ["topK"]);
	c != null && M(r, ["topK"], c);
	let l = N(t, ["candidateCount"]);
	l != null && M(r, ["candidateCount"], l);
	let u = N(t, ["maxOutputTokens"]);
	u != null && M(r, ["maxOutputTokens"], u);
	let d = N(t, ["stopSequences"]);
	d != null && M(r, ["stopSequences"], d);
	let f = N(t, ["responseLogprobs"]);
	f != null && M(r, ["responseLogprobs"], f);
	let p = N(t, ["logprobs"]);
	p != null && M(r, ["logprobs"], p);
	let m = N(t, ["presencePenalty"]);
	m != null && M(r, ["presencePenalty"], m);
	let h = N(t, ["frequencyPenalty"]);
	h != null && M(r, ["frequencyPenalty"], h);
	let g = N(t, ["seed"]);
	g != null && M(r, ["seed"], g);
	let _ = N(t, ["responseMimeType"]);
	_ != null && M(r, ["responseMimeType"], _);
	let v = N(t, ["responseSchema"]);
	v != null && M(r, ["responseSchema"], xo(v));
	let y = N(t, ["responseJsonSchema"]);
	if (y != null && M(r, ["responseJsonSchema"], So(y)), N(t, ["routingConfig"]) !== void 0) throw Error("routingConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(t, ["modelSelectionConfig"]) !== void 0) throw Error("modelSelectionConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let b = N(t, ["safetySettings"]);
	if (n !== void 0 && b != null) {
		let e = b;
		Array.isArray(e) && (e = e.map((e) => ll(e))), M(n, ["safetySettings"], e);
	}
	let x = N(t, ["tools"]);
	if (n !== void 0 && x != null) {
		let e = Eo(x);
		Array.isArray(e) && (e = e.map((e) => dl(To(e)))), M(n, ["tools"], e);
	}
	let S = N(t, ["toolConfig"]);
	n !== void 0 && S != null && M(n, ["toolConfig"], ul(S));
	let C = N(t, ["labels"]);
	n !== void 0 && C != null && M(n, ["labels"], C);
	let w = N(t, ["cachedContent"]);
	n !== void 0 && w != null && M(n, ["cachedContent"], ts(e, w));
	let T = N(t, ["responseModalities"]);
	T != null && M(r, ["responseModalities"], T);
	let E = N(t, ["mediaResolution"]);
	E != null && M(r, ["mediaResolution"], E);
	let D = N(t, ["speechConfig"]);
	if (D != null && M(r, ["speechConfig"], Co(D)), N(t, ["audioTimestamp"]) !== void 0) throw Error("audioTimestamp parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let ee = N(t, ["thinkingConfig"]);
	ee != null && M(r, ["thinkingConfig"], ee);
	let te = N(t, ["audioTranscriptionConfig"]);
	te != null && M(r, ["audioTranscriptionConfig"], te);
	let O = N(t, ["imageConfig"]);
	O != null && M(r, ["imageConfig"], Ec(O));
	let k = N(t, ["enableEnhancedCivicAnswers"]);
	if (k != null && M(r, ["enableEnhancedCivicAnswers"], k), N(t, ["modelArmorConfig"]) !== void 0) throw Error("modelArmorConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let A = N(t, ["continuationToken"]);
	if (n !== void 0 && A != null && M(n, ["continuationToken"], A), N(t, ["generationOutputConfig"]) !== void 0) throw Error("generationOutputConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let ne = N(t, ["store"]);
	return n !== void 0 && ne != null && M(n, ["store"], ne), r;
}
function xc(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["candidates"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => rc(e))), M(t, ["candidates"], e);
	}
	let i = N(e, ["modelVersion"]);
	i != null && M(t, ["modelVersion"], i);
	let a = N(e, ["promptFeedback"]);
	a != null && M(t, ["promptFeedback"], a);
	let o = N(e, ["responseId"]);
	o != null && M(t, ["responseId"], o);
	let s = N(e, ["usageMetadata"]);
	s != null && M(t, ["usageMetadata"], s);
	let c = N(e, ["modelStatus"]);
	return c != null && M(t, ["modelStatus"], c), t;
}
function Sc(e, t) {
	let n = {}, r = N(t, ["name"]);
	return r != null && M(n, ["_url", "name"], ps(e, r)), n;
}
function Cc(e, t) {
	let n = {}, r = N(t, ["name"]);
	return r != null && M(n, ["_url", "name"], ps(e, r)), n;
}
function wc(e) {
	let t = {}, n = N(e, ["authConfig"]);
	n != null && M(t, ["authConfig"], ys(n));
	let r = N(e, ["enableWidget"]);
	if (r != null && M(t, ["enableWidget"], r), N(e, ["groundingTypes"]) !== void 0) throw Error("groundingTypes parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function Tc(e) {
	let t = {};
	if (N(e, ["blockingConfidence"]) !== void 0) throw Error("blockingConfidence parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["excludeDomains"]) !== void 0) throw Error("excludeDomains parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let n = N(e, ["searchTypes"]);
	n != null && M(t, ["searchTypes"], n);
	let r = N(e, ["timeRangeFilter"]);
	return r != null && M(t, ["timeRangeFilter"], r), t;
}
function Ec(e) {
	let t = {}, n = N(e, ["aspectRatio"]);
	n != null && M(t, ["aspectRatio"], n);
	let r = N(e, ["imageSize"]);
	if (r != null && M(t, ["imageSize"], r), N(e, ["personGeneration"]) !== void 0) throw Error("personGeneration parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["outputMimeType"]) !== void 0) throw Error("outputMimeType parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["outputCompressionQuality"]) !== void 0) throw Error("outputCompressionQuality parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["imageOutputOptions"]) !== void 0) throw Error("imageOutputOptions parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["prominentPeople"]) !== void 0) throw Error("prominentPeople parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let i = N(e, ["background"]);
	i != null && M(t, ["background"], i);
	let a = N(e, ["task"]);
	return a != null && M(t, ["task"], a), t;
}
function el(e, t) {
	let n = {}, r = N(t, ["model"]);
	r != null && M(n, ["request", "model"], P(e, r));
	let i = N(t, ["contents"]);
	if (i != null) {
		let e = I(i);
		Array.isArray(e) && (e = e.map((e) => ac(e))), M(n, ["request", "contents"], e);
	}
	let a = N(t, ["metadata"]);
	a != null && M(n, ["metadata"], a);
	let o = N(t, ["config"]);
	return o != null && M(n, ["request", "generationConfig"], bc(e, o, N(n, ["request"], {}))), n;
}
function tl(e) {
	let t = {}, n = N(e, ["response"]);
	n != null && M(t, ["response"], xc(n));
	let r = N(e, ["metadata"]);
	r != null && M(t, ["metadata"], r);
	let i = N(e, ["error"]);
	i != null && M(t, ["error"], i);
	let a = t.response;
	if (a != null) {
		let e = new aa();
		Object.assign(e, a), t.response = e;
	}
	return t;
}
function nl(e, t) {
	let n = {}, r = N(e, ["pageSize"]);
	t !== void 0 && r != null && M(t, ["_query", "pageSize"], r);
	let i = N(e, ["pageToken"]);
	if (t !== void 0 && i != null && M(t, ["_query", "pageToken"], i), N(e, ["filter"]) !== void 0) throw Error("filter parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return n;
}
function rl(e, t) {
	let n = {}, r = N(e, ["pageSize"]);
	t !== void 0 && r != null && M(t, ["_query", "pageSize"], r);
	let i = N(e, ["pageToken"]);
	t !== void 0 && i != null && M(t, ["_query", "pageToken"], i);
	let a = N(e, ["filter"]);
	return t !== void 0 && a != null && M(t, ["_query", "filter"], a), n;
}
function il(e) {
	let t = {}, n = N(e, ["config"]);
	return n != null && nl(n, t), t;
}
function al(e) {
	let t = {}, n = N(e, ["config"]);
	return n != null && rl(n, t), t;
}
function ol(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["nextPageToken"]);
	r != null && M(t, ["nextPageToken"], r);
	let i = N(e, ["operations"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => Cs(e))), M(t, ["batchJobs"], e);
	}
	return t;
}
function sl(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["nextPageToken"]);
	r != null && M(t, ["nextPageToken"], r);
	let i = N(e, ["batchPredictionJobs"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => ws(e))), M(t, ["batchJobs"], e);
	}
	return t;
}
function cl(e) {
	let t = {}, n = N(e, ["mediaResolution"]);
	n != null && M(t, ["mediaResolution"], n);
	let r = N(e, ["toolCall"]);
	r != null && M(t, ["toolCall"], r);
	let i = N(e, ["toolResponse"]);
	i != null && M(t, ["toolResponse"], i);
	let a = N(e, ["audioTranscription"]);
	a != null && M(t, ["audioTranscription"], a);
	let o = N(e, ["codeExecutionResult"]);
	o != null && M(t, ["codeExecutionResult"], o);
	let s = N(e, ["executableCode"]);
	s != null && M(t, ["executableCode"], s);
	let c = N(e, ["fileData"]);
	c != null && M(t, ["fileData"], c);
	let l = N(e, ["functionCall"]);
	l != null && M(t, ["functionCall"], vc(l));
	let u = N(e, ["functionResponse"]);
	u != null && M(t, ["functionResponse"], u);
	let d = N(e, ["inlineData"]);
	d != null && M(t, ["inlineData"], d);
	let f = N(e, ["text"]);
	f != null && M(t, ["text"], f);
	let p = N(e, ["thought"]);
	p != null && M(t, ["thought"], p);
	let m = N(e, ["thoughtSignature"]);
	m != null && M(t, ["thoughtSignature"], m);
	let h = N(e, ["videoMetadata"]);
	h != null && M(t, ["videoMetadata"], h);
	let g = N(e, ["partMetadata"]);
	g != null && M(t, ["partMetadata"], g);
	let _ = N(e, ["mediaProcessing"]);
	_ != null && M(t, ["mediaProcessing"], _);
	let v = N(e, ["speechMetadata"]);
	v != null && M(t, ["speechMetadata"], v);
	let y = N(e, ["documentMetadata"]);
	y != null && M(t, ["documentMetadata"], y);
	let b = N(e, ["spreadsheetMetadata"]);
	b != null && M(t, ["spreadsheetMetadata"], b);
	let x = N(e, ["audioMetadata"]);
	x != null && M(t, ["audioMetadata"], x);
	let S = N(e, ["imageMetadata"]);
	return S != null && M(t, ["imageMetadata"], S), t;
}
function ll(e) {
	let t = {}, n = N(e, ["category"]);
	if (n != null && M(t, ["category"], n), N(e, ["method"]) !== void 0) throw Error("method parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let r = N(e, ["threshold"]);
	return r != null && M(t, ["threshold"], r), t;
}
function ul(e) {
	let t = {}, n = N(e, ["functionCallingConfig"]);
	n != null && M(t, ["functionCallingConfig"], yc(n));
	let r = N(e, ["retrievalConfig"]);
	r != null && M(t, ["retrievalConfig"], r);
	let i = N(e, ["includeServerSideToolInvocations"]);
	return i != null && M(t, ["includeServerSideToolInvocations"], i), t;
}
function dl(e) {
	let t = {};
	if (N(e, ["retrieval"]) !== void 0) throw Error("retrieval parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let n = N(e, ["googleMaps"]);
	n != null && M(t, ["googleMaps"], wc(n));
	let r = N(e, ["mcpServers"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["mcpServers"], e);
	}
	let i = N(e, ["codeExecution"]);
	i != null && M(t, ["codeExecution"], i);
	let a = N(e, ["computerUse"]);
	if (a != null && M(t, ["computerUse"], a), N(e, ["enterpriseWebSearch"]) !== void 0) throw Error("enterpriseWebSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["exaAiSearch"]) !== void 0) throw Error("exaAiSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let o = N(e, ["functionDeclarations"]);
	if (o != null) {
		let e = o;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["functionDeclarations"], e);
	}
	let s = N(e, ["googleSearch"]);
	s != null && M(t, ["googleSearch"], Tc(s));
	let c = N(e, ["googleSearchRetrieval"]);
	if (c != null && M(t, ["googleSearchRetrieval"], c), N(e, ["parallelAiSearch"]) !== void 0) throw Error("parallelAiSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let l = N(e, ["urlContext"]);
	l != null && M(t, ["urlContext"], l);
	let u = N(e, ["fileSearch"]);
	return u != null && M(t, ["fileSearch"], u), t;
}
function fl(e) {
	let t = {}, n = N(e, ["bigqueryDestination", "outputUri"]);
	n != null && M(t, ["bigqueryDestination"], n);
	let r = N(e, ["displayName"]);
	return r != null && M(t, ["displayName"], r), t;
}
function pl(e) {
	let t = {}, n = N(e, ["bigqueryDestination"]);
	n != null && M(t, ["bigqueryDestination", "outputUri"], n);
	let r = N(e, ["displayName"]);
	return r != null && M(t, ["displayName"], r), t;
}
var ml;
{
	let e = ml ||= {};
	e.PAGED_ITEM_BATCH_JOBS = "batchJobs", e.PAGED_ITEM_MODELS = "models", e.PAGED_ITEM_TUNING_JOBS = "tuningJobs", e.PAGED_ITEM_FILES = "files", e.PAGED_ITEM_CACHED_CONTENTS = "cachedContents", e.PAGED_ITEM_FILE_SEARCH_STORES = "fileSearchStores", e.PAGED_ITEM_DOCUMENTS = "documents", e.PAGED_ITEM_SKILLS = "skills";
}
var hl = class {
	constructor(e, t, n, r) {
		this.pageInternal = [], this.paramsInternal = {}, this.requestInternal = t, this.init(e, n, r);
	}
	init(e, t, n) {
		this.nameInternal = e, this.pageInternal = t[this.nameInternal] || [], this.sdkHttpResponseInternal = t?.sdkHttpResponse, this.idxInternal = 0;
		let r = { config: {} };
		(r = !n || Object.keys(n).length === 0 ? { config: {} } : typeof n == "object" ? Object.assign({}, n) : n).config && (r.config.pageToken = t.nextPageToken), this.paramsInternal = r, this.pageInternalSize = r.config?.pageSize ?? this.pageInternal.length;
	}
	initNextPage(e) {
		this.init(this.nameInternal, e, this.paramsInternal);
	}
	get page() {
		return this.pageInternal;
	}
	get name() {
		return this.nameInternal;
	}
	get pageSize() {
		return this.pageInternalSize;
	}
	get sdkHttpResponse() {
		return this.sdkHttpResponseInternal;
	}
	get params() {
		return this.paramsInternal;
	}
	get pageLength() {
		return this.pageInternal.length;
	}
	getItem(e) {
		return this.pageInternal[e];
	}
	[Symbol.asyncIterator]() {
		return {
			next: async () => {
				if (this.idxInternal >= this.pageLength) {
					if (this.hasNextPage()) await this.nextPage();
					else return {
						value: void 0,
						done: !0
					};
				}
				let e = this.getItem(this.idxInternal);
				return this.idxInternal += 1, {
					value: e,
					done: !1
				};
			},
			return: async () => ({
				value: void 0,
				done: !0
			})
		};
	}
	async nextPage() {
		if (!this.hasNextPage()) throw Error("No more pages to fetch.");
		let e = await this.requestInternal(this.params);
		return this.initNextPage(e), this.page;
	}
	hasNextPage() {
		return this.params.config?.pageToken !== void 0;
	}
}, gl = class extends st {
	constructor(e) {
		super(), this.apiClient = e, this.list = async (e = {}) => new hl(ml.PAGED_ITEM_BATCH_JOBS, (e) => this.listInternal(e), await this.listInternal(e), e), this.create = async (e) => (this.apiClient.isVertexAI() && (e.config = this.formatDestination(e.src, e.config)), this.createInternal(e)), this.createEmbeddings = async (e) => {
			if (console.warn("batches.createEmbeddings() is experimental and may change without notice."), this.apiClient.isVertexAI()) throw Error("Gemini Enterprise Agent Platform (previously known as Vertex AI) does not support batches.createEmbeddings.");
			return this.createEmbeddingsInternal(e);
		};
	}
	createInlinedGenerateContentRequest(e) {
		let t = cc(this.apiClient, e), n = j("{model}:batchGenerateContent", t._url), r = t.batch.inputConfig.requests, i = r.requests, a = [];
		for (let e of i) {
			let t = Object.assign({}, e);
			if (t.systemInstruction) {
				let e = t.systemInstruction;
				delete t.systemInstruction;
				let n = t.request;
				n.systemInstruction = e, t.request = n;
			}
			a.push(t);
		}
		return r.requests = a, delete t.config, delete t._url, delete t._query, {
			path: n,
			body: t
		};
	}
	getGcsUri(e) {
		if (typeof e == "string") return e.startsWith("gs://") ? e : void 0;
		if (!Array.isArray(e) && e.gcsUri && e.gcsUri.length > 0) return e.gcsUri[0];
	}
	getBigqueryUri(e) {
		if (typeof e == "string") return e.startsWith("bq://") ? e : void 0;
		if (!Array.isArray(e)) return e.bigqueryUri;
	}
	formatDestination(e, t) {
		let n = t ? Object.assign({}, t) : {}, r = Date.now().toString();
		if (n.displayName ||= `genaiBatchJob_${r}`, n.dest === void 0) {
			let t = this.getGcsUri(e), i = this.getBigqueryUri(e);
			if (t) n.dest = t.endsWith(".jsonl") ? `${t.slice(0, -6)}/dest` : `${t}_dest_${r}`;
			else if (i) n.dest = `${i}_dest_${r}`;
			else throw Error("Unsupported source for Gemini Enterprise Agent Platform (previously known as Vertex AI): No GCS or BigQuery URI found.");
		}
		return n;
	}
	async createInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = lc(this.apiClient, e);
			return t = j("batchPredictionJobs", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => ws(e));
		}
		{
			let r = cc(this.apiClient, e);
			return t = j("{model}:batchGenerateContent", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => Cs(e));
		}
	}
	async createEmbeddingsInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = uc(this.apiClient, e);
			return t = j("{model}:asyncBatchEmbedContent", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => Cs(e));
		}
	}
	async get(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = Cc(this.apiClient, e);
			return t = j("batchPredictionJobs/{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => ws(e));
		}
		{
			let r = Sc(this.apiClient, e);
			return t = j("batches/{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => Cs(e));
		}
	}
	async cancel(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = nc(this.apiClient, e);
			t = j("batchPredictionJobs/{name}:cancel", r._url), n = r._query, delete r._url, delete r._query, await this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			});
		} else {
			let r = tc(this.apiClient, e);
			t = j("batches/{name}:cancel", r._url), n = r._query, delete r._url, delete r._query, await this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			});
		}
	}
	async listInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = al(e);
			return t = j("batchPredictionJobs", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = sl(e), n = new ro();
				return Object.assign(n, t), n;
			});
		}
		{
			let r = il(e);
			return t = j("batches", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = ol(e), n = new ro();
				return Object.assign(n, t), n;
			});
		}
	}
	async delete(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = fc(this.apiClient, e);
			return t = j("batchPredictionJobs/{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "DELETE",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => mc(e));
		}
		{
			let r = dc(this.apiClient, e);
			return t = j("batches/{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "DELETE",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => pc(e));
		}
	}
};
function _l(e) {
	let t = {}, n = N(e, ["apiKey"]);
	if (n != null && M(t, ["apiKey"], n), N(e, ["apiKeyConfig"]) !== void 0) throw Error("apiKeyConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["authType"]) !== void 0) throw Error("authType parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["googleServiceAccountConfig"]) !== void 0) throw Error("googleServiceAccountConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["httpBasicAuthConfig"]) !== void 0) throw Error("httpBasicAuthConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["oauthConfig"]) !== void 0) throw Error("oauthConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["oidcConfig"]) !== void 0) throw Error("oidcConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function vl(e) {
	let t = {}, n = N(e, ["parts"]);
	if (n != null) {
		let e = n;
		Array.isArray(e) && (e = e.map((e) => mu(e))), M(t, ["parts"], e);
	}
	let r = N(e, ["role"]);
	return r != null && M(t, ["role"], r), t;
}
function yl(e) {
	let t = {}, n = N(e, ["parts"]);
	if (n != null) {
		let e = n;
		Array.isArray(e) && (e = e.map((e) => hu(e))), M(t, ["parts"], e);
	}
	let r = N(e, ["role"]);
	return r != null && M(t, ["role"], r), t;
}
function bl(e, t) {
	let n = {}, r = N(e, ["ttl"]);
	t !== void 0 && r != null && M(t, ["ttl"], r);
	let i = N(e, ["expireTime"]);
	t !== void 0 && i != null && M(t, ["expireTime"], i);
	let a = N(e, ["displayName"]);
	t !== void 0 && a != null && M(t, ["displayName"], a);
	let o = N(e, ["contents"]);
	if (t !== void 0 && o != null) {
		let e = I(o);
		Array.isArray(e) && (e = e.map((e) => vl(e))), M(t, ["contents"], e);
	}
	let s = N(e, ["systemInstruction"]);
	t !== void 0 && s != null && M(t, ["systemInstruction"], vl(F(s)));
	let c = N(e, ["tools"]);
	if (t !== void 0 && c != null) {
		let e = c;
		Array.isArray(e) && (e = e.map((e) => yu(e))), M(t, ["tools"], e);
	}
	let l = N(e, ["toolConfig"]);
	if (t !== void 0 && l != null && M(t, ["toolConfig"], _u(l)), N(e, ["kmsKeyName"]) !== void 0) throw Error("kmsKeyName parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return n;
}
function xl(e, t) {
	let n = {}, r = N(e, ["ttl"]);
	t !== void 0 && r != null && M(t, ["ttl"], r);
	let i = N(e, ["expireTime"]);
	t !== void 0 && i != null && M(t, ["expireTime"], i);
	let a = N(e, ["displayName"]);
	t !== void 0 && a != null && M(t, ["displayName"], a);
	let o = N(e, ["contents"]);
	if (t !== void 0 && o != null) {
		let e = I(o);
		Array.isArray(e) && (e = e.map((e) => yl(e))), M(t, ["contents"], e);
	}
	let s = N(e, ["systemInstruction"]);
	t !== void 0 && s != null && M(t, ["systemInstruction"], yl(F(s)));
	let c = N(e, ["tools"]);
	if (t !== void 0 && c != null) {
		let e = c;
		Array.isArray(e) && (e = e.map((e) => bu(e))), M(t, ["tools"], e);
	}
	let l = N(e, ["toolConfig"]);
	t !== void 0 && l != null && M(t, ["toolConfig"], l);
	let u = N(e, ["kmsKeyName"]);
	return t !== void 0 && u != null && M(t, ["encryption_spec", "kmsKeyName"], u), n;
}
function Sl(e, t) {
	let n = {}, r = N(t, ["model"]);
	r != null && M(n, ["model"], so(e, r));
	let i = N(t, ["config"]);
	return i != null && bl(i, n), n;
}
function Cl(e, t) {
	let n = {}, r = N(t, ["model"]);
	r != null && M(n, ["model"], so(e, r));
	let i = N(t, ["config"]);
	return i != null && xl(i, n), n;
}
function wl(e, t) {
	let n = {}, r = N(t, ["name"]);
	return r != null && M(n, ["_url", "name"], ts(e, r)), n;
}
function Tl(e, t) {
	let n = {}, r = N(t, ["name"]);
	return r != null && M(n, ["_url", "name"], ts(e, r)), n;
}
function El(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	return n != null && M(t, ["sdkHttpResponse"], n), t;
}
function eu(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	return n != null && M(t, ["sdkHttpResponse"], n), t;
}
function tu(e) {
	let t = {}, n = N(e, ["args"]);
	n != null && M(t, ["args"], n);
	let r = N(e, ["id"]);
	r != null && M(t, ["id"], r);
	let i = N(e, ["name"]);
	if (i != null && M(t, ["name"], i), N(e, ["partialArgs"]) !== void 0) throw Error("partialArgs parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["willContinue"]) !== void 0) throw Error("willContinue parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function nu(e) {
	let t = {}, n = N(e, ["allowedFunctionNames"]);
	n != null && M(t, ["allowedFunctionNames"], n);
	let r = N(e, ["mode"]);
	if (r != null && M(t, ["mode"], r), N(e, ["streamFunctionCallArguments"]) !== void 0) throw Error("streamFunctionCallArguments parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function ru(e, t) {
	let n = {}, r = N(t, ["name"]);
	return r != null && M(n, ["_url", "name"], ts(e, r)), n;
}
function iu(e, t) {
	let n = {}, r = N(t, ["name"]);
	return r != null && M(n, ["_url", "name"], ts(e, r)), n;
}
function au(e) {
	let t = {}, n = N(e, ["authConfig"]);
	n != null && M(t, ["authConfig"], _l(n));
	let r = N(e, ["enableWidget"]);
	if (r != null && M(t, ["enableWidget"], r), N(e, ["groundingTypes"]) !== void 0) throw Error("groundingTypes parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function ou(e) {
	let t = {};
	if (N(e, ["blockingConfidence"]) !== void 0) throw Error("blockingConfidence parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["excludeDomains"]) !== void 0) throw Error("excludeDomains parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let n = N(e, ["searchTypes"]);
	n != null && M(t, ["searchTypes"], n);
	let r = N(e, ["timeRangeFilter"]);
	return r != null && M(t, ["timeRangeFilter"], r), t;
}
function su(e, t) {
	let n = {}, r = N(e, ["pageSize"]);
	t !== void 0 && r != null && M(t, ["_query", "pageSize"], r);
	let i = N(e, ["pageToken"]);
	return t !== void 0 && i != null && M(t, ["_query", "pageToken"], i), n;
}
function cu(e, t) {
	let n = {}, r = N(e, ["pageSize"]);
	t !== void 0 && r != null && M(t, ["_query", "pageSize"], r);
	let i = N(e, ["pageToken"]);
	return t !== void 0 && i != null && M(t, ["_query", "pageToken"], i), n;
}
function lu(e) {
	let t = {}, n = N(e, ["config"]);
	return n != null && su(n, t), t;
}
function uu(e) {
	let t = {}, n = N(e, ["config"]);
	return n != null && cu(n, t), t;
}
function du(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["nextPageToken"]);
	r != null && M(t, ["nextPageToken"], r);
	let i = N(e, ["cachedContents"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["cachedContents"], e);
	}
	return t;
}
function fu(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["nextPageToken"]);
	r != null && M(t, ["nextPageToken"], r);
	let i = N(e, ["cachedContents"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["cachedContents"], e);
	}
	return t;
}
function pu(e) {
	let t = {};
	if (N(e, ["name"]) !== void 0) throw Error("name parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	if (N(e, ["streamableHttpTransport"]) !== void 0) throw Error("streamableHttpTransport parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return t;
}
function mu(e) {
	let t = {}, n = N(e, ["mediaResolution"]);
	n != null && M(t, ["mediaResolution"], n);
	let r = N(e, ["toolCall"]);
	r != null && M(t, ["toolCall"], r);
	let i = N(e, ["toolResponse"]);
	i != null && M(t, ["toolResponse"], i);
	let a = N(e, ["audioTranscription"]);
	a != null && M(t, ["audioTranscription"], a);
	let o = N(e, ["codeExecutionResult"]);
	o != null && M(t, ["codeExecutionResult"], o);
	let s = N(e, ["executableCode"]);
	s != null && M(t, ["executableCode"], s);
	let c = N(e, ["fileData"]);
	c != null && M(t, ["fileData"], c);
	let l = N(e, ["functionCall"]);
	l != null && M(t, ["functionCall"], tu(l));
	let u = N(e, ["functionResponse"]);
	u != null && M(t, ["functionResponse"], u);
	let d = N(e, ["inlineData"]);
	d != null && M(t, ["inlineData"], d);
	let f = N(e, ["text"]);
	f != null && M(t, ["text"], f);
	let p = N(e, ["thought"]);
	p != null && M(t, ["thought"], p);
	let m = N(e, ["thoughtSignature"]);
	m != null && M(t, ["thoughtSignature"], m);
	let h = N(e, ["videoMetadata"]);
	h != null && M(t, ["videoMetadata"], h);
	let g = N(e, ["partMetadata"]);
	g != null && M(t, ["partMetadata"], g);
	let _ = N(e, ["mediaProcessing"]);
	_ != null && M(t, ["mediaProcessing"], _);
	let v = N(e, ["speechMetadata"]);
	v != null && M(t, ["speechMetadata"], v);
	let y = N(e, ["documentMetadata"]);
	y != null && M(t, ["documentMetadata"], y);
	let b = N(e, ["spreadsheetMetadata"]);
	b != null && M(t, ["spreadsheetMetadata"], b);
	let x = N(e, ["audioMetadata"]);
	x != null && M(t, ["audioMetadata"], x);
	let S = N(e, ["imageMetadata"]);
	return S != null && M(t, ["imageMetadata"], S), t;
}
function hu(e) {
	let t = {}, n = N(e, ["mediaResolution"]);
	n != null && M(t, ["mediaResolution"], n);
	let r = N(e, ["toolCall"]);
	r != null && M(t, ["toolCall"], gu(r));
	let i = N(e, ["toolResponse"]);
	i != null && M(t, ["toolResponse"], vu(i));
	let a = N(e, ["audioTranscription"]);
	a != null && M(t, ["audioTranscription"], a);
	let o = N(e, ["codeExecutionResult"]);
	o != null && M(t, ["codeExecutionResult"], o);
	let s = N(e, ["executableCode"]);
	s != null && M(t, ["executableCode"], s);
	let c = N(e, ["fileData"]);
	c != null && M(t, ["fileData"], c);
	let l = N(e, ["functionCall"]);
	l != null && M(t, ["functionCall"], l);
	let u = N(e, ["functionResponse"]);
	u != null && M(t, ["functionResponse"], u);
	let d = N(e, ["inlineData"]);
	d != null && M(t, ["inlineData"], d);
	let f = N(e, ["text"]);
	f != null && M(t, ["text"], f);
	let p = N(e, ["thought"]);
	p != null && M(t, ["thought"], p);
	let m = N(e, ["thoughtSignature"]);
	m != null && M(t, ["thoughtSignature"], m);
	let h = N(e, ["videoMetadata"]);
	if (h != null && M(t, ["videoMetadata"], h), N(e, ["partMetadata"]) !== void 0) throw Error("partMetadata parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	let g = N(e, ["mediaProcessing"]);
	g != null && M(t, ["mediaProcessing"], g);
	let _ = N(e, ["speechMetadata"]);
	_ != null && M(t, ["speechMetadata"], _);
	let v = N(e, ["documentMetadata"]);
	v != null && M(t, ["documentMetadata"], v);
	let y = N(e, ["spreadsheetMetadata"]);
	y != null && M(t, ["spreadsheetMetadata"], y);
	let b = N(e, ["audioMetadata"]);
	b != null && M(t, ["audioMetadata"], b);
	let x = N(e, ["imageMetadata"]);
	return x != null && M(t, ["imageMetadata"], x), t;
}
function gu(e) {
	let t = {}, n = N(e, ["id"]);
	n != null && M(t, ["id"], n);
	let r = N(e, ["toolType"]);
	r != null && M(t, ["toolType"], r);
	let i = N(e, ["args"]);
	if (i != null && M(t, ["args"], i), N(e, ["toolName"]) !== void 0) throw Error("toolName parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return t;
}
function _u(e) {
	let t = {}, n = N(e, ["functionCallingConfig"]);
	n != null && M(t, ["functionCallingConfig"], nu(n));
	let r = N(e, ["retrievalConfig"]);
	r != null && M(t, ["retrievalConfig"], r);
	let i = N(e, ["includeServerSideToolInvocations"]);
	return i != null && M(t, ["includeServerSideToolInvocations"], i), t;
}
function vu(e) {
	let t = {}, n = N(e, ["id"]);
	n != null && M(t, ["id"], n);
	let r = N(e, ["toolType"]);
	r != null && M(t, ["toolType"], r);
	let i = N(e, ["response"]);
	return i != null && M(t, ["response"], i), t;
}
function yu(e) {
	let t = {};
	if (N(e, ["retrieval"]) !== void 0) throw Error("retrieval parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let n = N(e, ["googleMaps"]);
	n != null && M(t, ["googleMaps"], au(n));
	let r = N(e, ["mcpServers"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["mcpServers"], e);
	}
	let i = N(e, ["codeExecution"]);
	i != null && M(t, ["codeExecution"], i);
	let a = N(e, ["computerUse"]);
	if (a != null && M(t, ["computerUse"], a), N(e, ["enterpriseWebSearch"]) !== void 0) throw Error("enterpriseWebSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["exaAiSearch"]) !== void 0) throw Error("exaAiSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let o = N(e, ["functionDeclarations"]);
	if (o != null) {
		let e = o;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["functionDeclarations"], e);
	}
	let s = N(e, ["googleSearch"]);
	s != null && M(t, ["googleSearch"], ou(s));
	let c = N(e, ["googleSearchRetrieval"]);
	if (c != null && M(t, ["googleSearchRetrieval"], c), N(e, ["parallelAiSearch"]) !== void 0) throw Error("parallelAiSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let l = N(e, ["urlContext"]);
	l != null && M(t, ["urlContext"], l);
	let u = N(e, ["fileSearch"]);
	return u != null && M(t, ["fileSearch"], u), t;
}
function bu(e) {
	let t = {}, n = N(e, ["retrieval"]);
	n != null && M(t, ["retrieval"], n);
	let r = N(e, ["googleMaps"]);
	r != null && M(t, ["googleMaps"], r);
	let i = N(e, ["mcpServers"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => pu(e))), M(t, ["mcpServers"], e);
	}
	let a = N(e, ["codeExecution"]);
	a != null && M(t, ["codeExecution"], a);
	let o = N(e, ["computerUse"]);
	o != null && M(t, ["computerUse"], o);
	let s = N(e, ["enterpriseWebSearch"]);
	s != null && M(t, ["enterpriseWebSearch"], s);
	let c = N(e, ["exaAiSearch"]);
	c != null && M(t, ["exaAiSearch"], c);
	let l = N(e, ["functionDeclarations"]);
	if (l != null) {
		let e = l;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["functionDeclarations"], e);
	}
	let u = N(e, ["googleSearch"]);
	u != null && M(t, ["googleSearch"], u);
	let d = N(e, ["googleSearchRetrieval"]);
	d != null && M(t, ["googleSearchRetrieval"], d);
	let f = N(e, ["parallelAiSearch"]);
	f != null && M(t, ["parallelAiSearch"], f);
	let p = N(e, ["urlContext"]);
	if (p != null && M(t, ["urlContext"], p), N(e, ["fileSearch"]) !== void 0) throw Error("fileSearch parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return t;
}
function xu(e, t) {
	let n = {}, r = N(e, ["ttl"]);
	t !== void 0 && r != null && M(t, ["ttl"], r);
	let i = N(e, ["expireTime"]);
	return t !== void 0 && i != null && M(t, ["expireTime"], i), n;
}
function Su(e, t) {
	let n = {}, r = N(e, ["ttl"]);
	t !== void 0 && r != null && M(t, ["ttl"], r);
	let i = N(e, ["expireTime"]);
	return t !== void 0 && i != null && M(t, ["expireTime"], i), n;
}
function Cu(e, t) {
	let n = {}, r = N(t, ["name"]);
	r != null && M(n, ["_url", "name"], ts(e, r));
	let i = N(t, ["config"]);
	return i != null && xu(i, n), n;
}
function wu(e, t) {
	let n = {}, r = N(t, ["name"]);
	r != null && M(n, ["_url", "name"], ts(e, r));
	let i = N(t, ["config"]);
	return i != null && Su(i, n), n;
}
var Tu = class extends st {
	constructor(e) {
		super(), this.apiClient = e, this.list = async (e = {}) => new hl(ml.PAGED_ITEM_CACHED_CONTENTS, (e) => this.listInternal(e), await this.listInternal(e), e);
	}
	async create(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = Cl(this.apiClient, e);
			return t = j("cachedContents", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => e);
		}
		{
			let r = Sl(this.apiClient, e);
			return t = j("cachedContents", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => e);
		}
	}
	async get(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = iu(this.apiClient, e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => e);
		}
		{
			let r = ru(this.apiClient, e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => e);
		}
	}
	async delete(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = Tl(this.apiClient, e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "DELETE",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = eu(e), n = new ba();
				return Object.assign(n, t), n;
			});
		}
		{
			let r = wl(this.apiClient, e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "DELETE",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = El(e), n = new ba();
				return Object.assign(n, t), n;
			});
		}
	}
	async update(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = wu(this.apiClient, e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "PATCH",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => e);
		}
		{
			let r = Cu(this.apiClient, e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "PATCH",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => e);
		}
	}
	async listInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = uu(e);
			return t = j("cachedContents", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = fu(e), n = new xa();
				return Object.assign(n, t), n;
			});
		}
		{
			let r = lu(e);
			return t = j("cachedContents", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = du(e), n = new xa();
				return Object.assign(n, t), n;
			});
		}
	}
};
function Eu(e) {
	if (e.candidates == null || e.candidates.length === 0) return !1;
	let t = e.candidates[0]?.content;
	return t !== void 0 && ed(t);
}
function ed(e) {
	if (e.parts === void 0 || e.parts.length === 0) return !1;
	for (let t of e.parts) if (t === void 0 || Object.keys(t).length === 0) return !1;
	return !0;
}
function td(e) {
	if (e.length !== 0) {
		for (let t of e) if (t.role !== "user" && t.role !== "model") throw Error(`Role must be user or model, but got ${t.role}.`);
	}
}
function nd(e) {
	if (e === void 0 || e.length === 0) return [];
	let t = [], n = e.length, r = 0;
	for (; r < n;) if (e[r].role === "user") t.push(e[r]), r++;
	else {
		let i = [], a = !0;
		for (; r < n && e[r].role === "model";) i.push(e[r]), a && !ed(e[r]) && (a = !1), r++;
		a ? t.push(...i) : t.pop();
	}
	return t;
}
var rd = class {
	constructor(e, t) {
		this.modelsModule = e, this.apiClient = t;
	}
	create(e) {
		return new id(this.apiClient, this.modelsModule, e.model, e.config, structuredClone(e.history));
	}
}, id = class {
	constructor(e, t, n, r = {}, i = []) {
		this.apiClient = e, this.modelsModule = t, this.model = n, this.config = r, this.history = i, this.sendPromise = Promise.resolve(), td(i);
	}
	async sendMessage(e) {
		await this.sendPromise;
		let t = F(e.message), n = this.modelsModule.generateContent({
			model: this.model,
			contents: this.getHistory(!0).concat(t),
			config: e.config ?? this.config
		});
		return this.sendPromise = (async () => {
			let e = await n, r = e.candidates?.[0]?.content, i = e.automaticFunctionCallingHistory, a = this.getHistory(!0).length, o = [];
			i != null && (o = i.slice(a) ?? []);
			let s = r ? [r] : [];
			this.recordHistory(t, s, o);
		})(), await this.sendPromise.catch(() => {
			this.sendPromise = Promise.resolve();
		}), n;
	}
	async sendMessageStream(e) {
		await this.sendPromise;
		let t = F(e.message), n = this.modelsModule.generateContentStream({
			model: this.model,
			contents: this.getHistory(!0).concat(t),
			config: e.config ?? this.config
		});
		this.sendPromise = n.then(() => void 0).catch(() => void 0);
		let r = await n;
		return this.processStreamResponse(r, t);
	}
	getHistory(e = !1) {
		let t = e ? nd(this.history) : this.history;
		return structuredClone(t);
	}
	processStreamResponse(e, t) {
		return E(this, arguments, function* () {
			var n, r, i, a;
			let o = [], s = !0, c = !1;
			try {
				for (var l = !0, u = D(e), d; d = yield T(u.next()), !(n = d.done); l = !0) {
					a = d.value, l = !1;
					let e = a;
					if (Eu(e)) {
						let t = e.candidates?.[0]?.content;
						t !== void 0 && o.push(t);
					} else s = !1;
					e.candidates?.[0]?.finishReason !== void 0 && (c = !0), yield yield T(e);
				}
			} catch (e) {
				r = { error: e };
			} finally {
				try {
					!l && !n && (i = u.return) && (yield T(i.call(u)));
				} finally {
					if (r) throw r.error;
				}
			}
			this.recordHistory(t, s && c ? o : []);
		});
	}
	recordHistory(e, t, n) {
		let r = [];
		t.length > 0 && t.every((e) => e.role !== void 0) ? r = t : r.push({
			role: "model",
			parts: []
		}), n && n.length > 0 ? this.history.push(...nd(n)) : this.history.push(e), this.history.push(...r);
	}
}, ad = class e extends Error {
	constructor(t) {
		super(t.message), this.name = "ApiError", this.status = t.status, Object.setPrototypeOf(this, e.prototype);
	}
}, od = class e extends Error {
	constructor(t) {
		super(t.message, { cause: t.cause }), this.name = "ContinuationInterruptedError", this.cause === void 0 && (this.cause = t.cause), this.partialInteraction = t.partialInteraction, this.continuationToken = t.continuationToken, this.interactionId = t.interactionId, this.continuationIds = [...t.continuationIds ?? []], Object.setPrototypeOf(this, e.prototype);
	}
};
function sd(e) {
	let t = {}, n = N(e, ["file"]);
	return n != null && M(t, ["file"], n), t;
}
function cd(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	return n != null && M(t, ["sdkHttpResponse"], n), t;
}
function ld(e) {
	let t = {}, n = N(e, ["name"]);
	return n != null && M(t, ["_url", "file"], is(n)), t;
}
function ud(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	return n != null && M(t, ["sdkHttpResponse"], n), t;
}
function dd(e) {
	let t = {}, n = N(e, ["name"]);
	return n != null && M(t, ["_url", "file"], is(n)), t;
}
function fd(e) {
	let t = {}, n = N(e, ["uris"]);
	return n != null && M(t, ["uris"], n), t;
}
function pd(e, t) {
	let n = {}, r = N(e, ["pageSize"]);
	t !== void 0 && r != null && M(t, ["_query", "pageSize"], r);
	let i = N(e, ["pageToken"]);
	return t !== void 0 && i != null && M(t, ["_query", "pageToken"], i), n;
}
function md(e) {
	let t = {}, n = N(e, ["config"]);
	return n != null && pd(n, t), t;
}
function hd(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["nextPageToken"]);
	r != null && M(t, ["nextPageToken"], r);
	let i = N(e, ["files"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["files"], e);
	}
	return t;
}
function gd(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["files"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["files"], e);
	}
	return t;
}
var _d = class extends st {
	constructor(e) {
		super(), this.apiClient = e, this.list = async (e = {}) => new hl(ml.PAGED_ITEM_FILES, (e) => this.listInternal(e), await this.listInternal(e), e);
	}
	async upload(e) {
		if (this.apiClient.isVertexAI()) throw Error("Gemini Enterprise Agent Platform (previously known as Vertex AI) does not support uploading files. You can share files through a GCS bucket.");
		return this.apiClient.uploadFile(e.file, e.config).then((e) => e);
	}
	async download(e) {
		await this.apiClient.downloadFile(e);
	}
	async registerFiles(e) {
		throw Error("registerFiles is only supported in Node.js environments.");
	}
	async _registerFiles(e) {
		return this.registerFilesInternal(e);
	}
	async listInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = md(e);
			return t = j("files", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = hd(e), n = new Ea();
				return Object.assign(n, t), n;
			});
		}
	}
	async createInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = sd(e);
			return t = j("upload/{api_version}/files", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => {
				let t = cd(e), n = new eo();
				return Object.assign(n, t), n;
			});
		}
	}
	async get(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = dd(e);
			return t = j("files/{file}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => e);
		}
	}
	async delete(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = ld(e);
			return t = j("files/{file}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "DELETE",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = ud(e), n = new to();
				return Object.assign(n, t), n;
			});
		}
	}
	async registerFilesInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = fd(e);
			return t = j("files:register", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => {
				let t = gd(e), n = new no();
				return Object.assign(n, t), n;
			});
		}
	}
}, vd = 3, yd = "automatic_continuation: false cannot be used with background: true.", bd = "Interaction stopped before completion (status='requires_continuation') with a continuation_token because the per-request decode token limit was reached. To resume decoding automatically, pass automatic_continuation: true (note: each continuation hop re-prefills and bills input tokens), or use background: true (the most cost-efficient option for server-managed continuation), or resume manually by passing continuation_token to interactions.create() (with previous_interaction_id set to this interaction's id and no input, or with the original input when store: false).", xd = /* @__PURE__ */ new Set([
	void 0,
	"in_progress",
	"requires_continuation"
]), Sd = /* @__PURE__ */ new Set(["interaction.created", "interaction.status_update"]), Cd = {
	cached_tokens_by_modality: ["modality", "tokens"],
	input_tokens_by_modality: ["modality", "tokens"],
	output_tokens_by_modality: ["modality", "tokens"],
	tool_use_tokens_by_modality: ["modality", "tokens"],
	grounding_tool_count: ["type", "count"]
}, wd = !1;
function Td(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function L(e, t) {
	return Td(e) ? e[t] : void 0;
}
function Ed(e) {
	return typeof e == "string" && e ? e : void 0;
}
function ef(e) {
	return typeof e == "number" && Number.isInteger(e);
}
function tf(e) {
	return e == null;
}
var nf = class e extends Error {
	constructor(t) {
		super(t), this.name = "ContinuationTimeoutError", Object.setPrototypeOf(this, e.prototype);
	}
}, rf = class {
	constructor(e, t = {}) {
		this.timeoutMs = e, this.now = t.now ?? Date.now, (t.enabled ?? !0) && typeof e == "number" && Number.isFinite(e) && (this.deadlineMs = this.now() + e);
	}
	get bounded() {
		return this.deadlineMs !== void 0;
	}
	remainingMs() {
		if (this.deadlineMs !== void 0) return this.deadlineMs - this.now();
	}
	expired() {
		let e = this.remainingMs();
		return e !== void 0 && e <= 0;
	}
	hopTimeoutMs() {
		let e = this.remainingMs();
		return e === void 0 ? this.timeoutMs : Math.max(1, Math.ceil(e));
	}
	check() {
		if (this.expired()) throw new nf(`interactions.create() timed out after ${this.timeoutMs} ms before automatic continuation finished. Increase the timeout (it bounds the whole call, across continuation hops) or resume from the continuation_token.`);
	}
};
function af(e, t, n) {
	if (!(n && e.store !== !1)) return Object.assign(Object.assign({}, e), { continuation_token: t });
	let { input: r } = e, i = C(e, ["input"]);
	return Object.assign(Object.assign({}, i), {
		continuation_token: t,
		previous_interaction_id: n
	});
}
function of(e, t) {
	let n = e.background === !0, r = e.stream === !0;
	if (n && t === !1) throw Error(yd);
	let i = (t ?? !0) !== !1 && !n && !(!tf(L(e, "agent")) || !tf(L(e, "agent_config")));
	return {
		body: e,
		stream: r,
		callerToken: Ed(e.continuation_token),
		enableContinuation: i
	};
}
function sf(e, t, n) {
	return t === void 0 ? e.body : af(e.body, t, n);
}
function cf() {
	wd || (wd = !0, console.warn(bd));
}
function lf(e) {
	bf(e) && cf();
}
function uf(e) {
	return E(this, arguments, function* () {
		var t, n, r, i;
		let a, o;
		try {
			for (var s = !0, c = D(e), l; l = yield T(c.next()), !(t = l.done); s = !0) {
				i = l.value, s = !1;
				let e = i;
				[a, o] = df(e, a, o), yield yield T(e);
			}
		} catch (e) {
			n = { error: e };
		} finally {
			try {
				!s && !t && (r = c.return) && (yield T(r.call(c)));
			} finally {
				if (n) throw n.error;
			}
		}
		a === "requires_continuation" && o && cf();
	});
}
function df(e, t, n) {
	let r = L(e, "event_type");
	if (r === "error") return ["error", void 0];
	let i = L(e, "interaction");
	if (i != null) {
		let e = Ed(L(i, "status"));
		e && (t = e);
		let a = Ed(L(i, "continuation_token"));
		(r === "interaction.completed" || a) && (n = a);
	}
	let a = Ed(L(e, "status"));
	a && (t = a);
	let o = Ed(L(e, "continuation_token"));
	return o && (n = o), [t, n];
}
function ff(e, t) {
	let n = L(e, "event_type");
	return n === "interaction.status_update" ? !Ed(L(e, "continuation_token")) && t : n === "interaction.completed" ? !1 : typeof n == "string" && Sd.has(n) ? t : !0;
}
function pf(e) {
	return Ed(L(e, "interaction_id")) ?? Ed(L(L(e, "interaction"), "id"));
}
function mf(e, t) {
	return !!t && xd.has(e);
}
function hf(e, t, n, r) {
	return t === "requires_continuation" || r !== n ? 0 : e + 1;
}
var gf = class {
	constructor(e) {
		this.options = e, this.hopIds = [], this.noProgressReconnects = 0, this.nextToken = e.initialContinuationToken, this.initialToken = e.initialContinuationToken, this.hop = {
			startToken: this.nextToken,
			startTokenOwnerId: void 0,
			token: this.nextToken,
			tokenOwnerId: void 0,
			interactionId: void 0,
			status: void 0,
			streamOpened: !1,
			contentSinceCheckpoint: !1
		};
	}
	startHop(e = !1) {
		return this.hop = {
			startToken: this.nextToken,
			startTokenOwnerId: this.nextTokenOwnerId,
			token: this.nextToken,
			tokenOwnerId: this.nextTokenOwnerId,
			interactionId: void 0,
			status: void 0,
			streamOpened: e,
			contentSinceCheckpoint: !1
		}, [this.nextToken, this.nextTokenOwnerId];
	}
	markStreamOpened() {
		this.hop.streamOpened = !0;
	}
	observe(e) {
		let t = this.hop;
		t.streamOpened = !0;
		let n = pf(e);
		n && (t.interactionId = n, this.hopIds.includes(n) || this.hopIds.push(n));
		let r = t.token;
		return [t.status, t.token] = df(e, t.status, t.token), t.token && t.token !== r && (t.tokenOwnerId = t.interactionId), t.contentSinceCheckpoint = ff(e, t.contentSinceCheckpoint), e;
	}
	canResumeHop() {
		let e = this.hop;
		return !e.contentSinceCheckpoint && mf(e.status, e.token);
	}
	fail(e) {
		let t = this.hop, n = mf(t.status, t.token) ? t.token : void 0;
		return !n || n === this.initialToken ? e.error : new od({
			message: `Automatic continuation of the stream was interrupted: ${_f(e.error)}. The continuationToken can be used to resume (output yielded after a mid-hop checkpoint is re-generated).`,
			cause: e.error,
			partialInteraction: void 0,
			continuationToken: n,
			interactionId: this.options.store === !1 ? void 0 : t.tokenOwnerId,
			continuationIds: [...this.hopIds]
		});
	}
	endHop(e) {
		var t;
		let n = this.hop;
		if (e && (e.error instanceof nf || (t = this.options).isFatalError?.call(t, e.error)) || e && !n.streamOpened && !this.options.isConnectionError(e.error)) throw this.fail(e);
		if (!this.canResumeHop() || n.status === "requires_continuation" && n.token === n.startToken) {
			if (e) throw this.fail(e);
			return !1;
		}
		if (this.noProgressReconnects = hf(this.noProgressReconnects, n.status, n.startToken, n.token), this.noProgressReconnects === 0 && (this.lastError = void 0), e && (this.lastError = e), this.noProgressReconnects > vd) {
			if (this.lastError) throw this.fail(this.lastError);
			return !1;
		}
		return this.nextToken = n.token, this.nextTokenOwnerId = n.tokenOwnerId, !0;
	}
};
function _f(e) {
	return e instanceof Error ? e.message || e.name : String(e);
}
async function vf(e) {
	if (e?.return) try {
		await e.return();
	} catch {}
}
function yf(e, t, n) {
	return E(this, arguments, function* () {
		let r = n.deadline ?? new rf(void 0), i = n.wrapIterationError ?? ((e) => e), a = new gf({
			initialContinuationToken: n.initialContinuationToken,
			isConnectionError: n.isConnectionError,
			isFatalError: n.isFatalError,
			store: n.store
		}), o, s = !0;
		try {
			for (;;) {
				let [n, c] = a.startHop(s), l;
				if (s) s = !1, o = e[Symbol.asyncIterator]();
				else {
					yield T(vf(o)), o = void 0;
					try {
						r.check();
						let e = yield T(t(n, c));
						a.markStreamOpened(), o = e[Symbol.asyncIterator]();
					} catch (e) {
						l = { error: e };
					}
				}
				if (!l && o) for (;;) {
					let e;
					try {
						r.check(), e = yield T(o.next());
					} catch (e) {
						l = { error: e instanceof nf ? e : i(e) };
						break;
					}
					if (e.done) break;
					yield yield T(a.observe(e.value));
				}
				if (!a.endHop(l)) break;
			}
		} finally {
			yield T(vf(o));
		}
	});
}
function bf(e) {
	if (L(e, "status") === "requires_continuation") return Ed(L(e, "continuation_token"));
}
function xf(e, t) {
	let n = bf(e);
	if (n !== t) return n;
}
function Sf(e) {
	return Td(e) && Array.isArray(e.steps) ? e : void 0;
}
function Cf(e, t, n, r) {
	let i = ep(t, r), a = r.store !== !1 && L(t[0], "store") !== !1;
	return new od({
		message: `Automatic continuation was interrupted after ${t.length} completed hop(s): ${_f(e)}. The partial interaction (status 'requires_continuation') and its continuationToken can be used to resume.`,
		cause: e,
		partialInteraction: i,
		continuationToken: n,
		interactionId: a ? Ed(L(t[t.length - 1], "id")) : void 0,
		continuationIds: Ef(t)
	});
}
async function wf(e, t, n = {}) {
	let r = n.deadline ?? new rf(void 0), i = [e], a = n.initialContinuationToken;
	for (;;) {
		let e = xf(i[i.length - 1], a), o;
		if (!e) return ep(i, n);
		try {
			r.check(), o = await t(e, Ed(L(i[i.length - 1], "id")));
		} catch (t) {
			throw Cf(t, i, e, n);
		}
		i.push(o), a = e;
	}
}
function Tf(e) {
	let t = 0;
	for (; t < e.length && L(e[t], "type") === "user_input";) t++;
	return e.slice(t);
}
function Ef(e) {
	let t = [];
	for (let n of e) {
		let e = L(n, "continuation_ids");
		if (Array.isArray(e)) for (let n of e) Ed(n) && t.push(n);
		let r = Ed(L(n, "id"));
		r && t.push(r);
	}
	return Array.from(new Set(t));
}
function ep(e, t = {}) {
	let n = t.normalizeInteraction ?? Sf, r = t.finalizeInteraction ?? ((e) => e), i = e[e.length - 1], a = n(i);
	if (!a) return i;
	let o = [];
	e.forEach((e, t) => {
		let n = L(e, "steps");
		Array.isArray(n) && (t > 0 && (n = Tf(n)), o.push(...n));
	});
	let s = Object.assign(Object.assign({}, a), {
		steps: o,
		continuation_ids: Ef(e)
	});
	if (e.length > 1) for (let t of [
		"previous_interaction_id",
		"created",
		"input"
	]) {
		let n = L(e[0], t);
		n === void 0 ? delete s[t] : s[t] = n;
	}
	let c = np(e.map((e) => L(e, "usage")).filter(Td));
	return c !== void 0 && (s.usage = c), r(s);
}
function tp(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	for (let i of e) for (let e of i) {
		let i = L(e, t), a = L(e, n), o = r.get(i);
		if (o === void 0) {
			r.set(i, e);
			continue;
		}
		let s = L(o, n);
		ef(s) && ef(a) && Td(o) && r.set(i, Object.assign(Object.assign({}, o), { [n]: s + a }));
	}
	return Array.from(r.values());
}
function np(e) {
	if (e.length === 0) return;
	let t = e[0], n = e[e.length - 1], r = [];
	for (let t of e) for (let e of Object.keys(t)) r.includes(e) || r.push(e);
	let i = {};
	for (let t of r) {
		if (t === "initial_input_tokens") continue;
		let n = e.map((e) => e[t]).filter((e) => !tf(e));
		if (n.length !== 0) {
			if (n.every(ef)) i[t] = n.reduce((e, t) => e + t, 0);
			else if (t in Cd && n.every((e) => Array.isArray(e))) {
				let [e, r] = Cd[t];
				i[t] = tp(n, e, r);
			}
		}
	}
	let a = tf(t.initial_input_tokens) ? t.total_input_tokens : t.initial_input_tokens, o = Object.assign(Object.assign({}, n), i);
	return tf(a) ? delete o.initial_input_tokens : o.initial_input_tokens = a, o;
}
var rp = Object.prototype.hasOwnProperty, ip = /[\t\n\r]/g, ap = /^[\x00-\x20]+|[\x00-\x20]+$/g, op = /[?#]/, sp = /[/\\]/, cp = /^(?:\.|%2e){1,2}$/i, lp = /^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|[/\\]{2})/;
function up(e, t) {
	let n = e.length === 1 ? `Parameter '${e[0]}'` : `Parameters '${e.join("', '")}'`;
	return /* @__PURE__ */ Error(`${n} ${t}`);
}
function dp(e, t) {
	let n = /\{([a-zA-Z0-9_][a-zA-Z0-9_-]*?)\}/g;
	return function(r = {}) {
		let i = [], a = !1, o = e.split("/").map((e) => {
			let o = [], s = e.replace(n, function(e, n) {
				if (!rp.call(r, n)) throw Error(`Parameter '${n}' is required`);
				let i = r[n];
				if (typeof i != "string" && typeof i != "number") throw Error(`Parameter '${n}' must be a string or number`);
				let a = t?.charEncoding === "percent" ? encodeURIComponent(`${i}`) : `${i}`;
				if (t?.rejectDotSegments && op.test(a)) throw up([n], "must not contain an unencoded '?' or '#'");
				return a !== "" && o.push(n), a;
			});
			if (t?.rejectDotSegments && o.length > 0 && (s.replace(ip, "").split(op, 1)[0] ?? "").split(sp).some((e) => cp.test(e.replace(ap, "")))) throw up(o, "must not form a '.' or '..' path segment");
			return a ||= (i.push(...o), s.replace(ap, "") !== ""), s;
		}).join("/").replace(/^\/+/, "");
		if (t?.rejectDotSegments && i.length > 0 && function(e) {
			return lp.test(e.replace(ip, "").replace(ap, ""));
		}(o)) throw up(i, "must not start the path with a URL scheme or '//'");
		return o;
	};
}
var fp = ["https://generativelanguage.googleapis.com"];
function pp(e) {
	let t = e.server_url, n = {};
	if (!t) {
		let n = e.server_idx ?? 0;
		if (n < 0 || n >= fp.length) throw Error(`Invalid server index ${n}`);
		t = fp[n] || "";
	}
	let r = dp(t)(n);
	return new URL(r);
}
var mp = { userAgent: "speakeasy-sdk/typescript 2.4.1-preview.4 internal v1beta @google/genai" }, hp = void 0;
function gp() {
	var e;
	if (hp) return hp;
	let t = globalThis, n = {};
	return n = "Deno" in globalThis ? ((e = t.Deno?.env)?.toObject)?.call(e) ?? {} : t.process?.env ?? {}, hp = Object.create(n, { GOOGLE_GENAI_DEBUG: { get: () => function(e) {
		return [
			"true",
			"1",
			"yes",
			"on"
		].includes(String(e).trim().toLowerCase());
	}(n.GOOGLE_GENAI_DEBUG) } });
}
function _p(e) {
	let t = Object.assign({}, e), n = gp();
	return n.GOOGLE_GENAI_API_VERSION !== void 0 && (t.api_version ??= n.GOOGLE_GENAI_API_VERSION), n.GOOGLE_GENAI_USER_PROJECT !== void 0 && (t.user_project ??= n.GOOGLE_GENAI_USER_PROJECT), t;
}
var vp = "2026-05-20", yp = Symbol.for("undici.globalDispatcher.1"), bp = class {
	constructor(e) {
		this.options = e;
	}
	getDefaultHeaders() {
		return this.options.defaultHeaders;
	}
	async resolveGoogleGenAISecurity(e) {
		return Ep(await this.options.getAuthHeaders(e));
	}
}, xp = class {
	beforeCreateRequest(e, t) {
		let n = Object.assign({}, t.options ?? {});
		return sm() && !cm(e.options.http_client) && !("dispatcher" in n) && (n.dispatcher = lm()), Object.assign(Object.assign({}, t), {
			url: Sp(t.url),
			options: n
		});
	}
	async beforeRequest(e, t) {
		if (em(t.headers, wp(e.security_source)), tm(e, t.headers), rm(t.headers)) return t;
		let n = await Cp(e.security_source, t.url);
		return em(t.headers, n?.default_headers), nm(t.headers, n), t;
	}
};
function Sp(e) {
	let [, t, ...n] = e.pathname.split("/");
	if (!t) return e;
	let r = decodeURIComponent(t);
	if (!r.includes("/")) return e;
	let i = new URL(e);
	return i.pathname = `/${r}/${n.join("/")}`, i;
}
async function Cp(e, t) {
	if (am(e)) return e.resolveGoogleGenAISecurity(t);
	let n = typeof e == "function" ? await e() : e;
	return im(n) ? Tp(n) : Tp(void 0);
}
function wp(e) {
	if (am(e)) return e.getDefaultHeaders?.call(e) ?? e.defaultHeaders;
	if (im(e)) return e.default_headers;
}
function Tp(e) {
	let t = gp(), n = Object.assign(Object.assign({}, e), {
		api_key: e?.api_key ?? t.GOOGLE_GENAI_API_KEY,
		access_token: e?.access_token ?? t.GOOGLE_GENAI_ACCESS_TOKEN
	});
	return om(n) ? n : void 0;
}
function Ep(e) {
	let t = {};
	for (let [n, r] of e) {
		let e = n.toLowerCase();
		e !== "authorization" && e !== "x-goog-api-key" && (t[n] = r);
	}
	let n = {
		access_token: e.get("authorization") ?? void 0,
		api_key: e.get("x-goog-api-key") ?? void 0,
		default_headers: Object.keys(t).length ? t : void 0
	};
	return om(n) ? n : void 0;
}
function em(e, t) {
	if (t) for (let [n, r] of new Headers(t)) {
		let t = e.get(n);
		(t === null || n.toLowerCase() === "user-agent" && t === mp.userAgent) && e.set(n, r);
	}
}
function tm(e, t) {
	e.options.user_project !== void 0 && t.get("x-goog-user-project") === null && t.set("x-goog-user-project", e.options.user_project);
}
function nm(e, t) {
	var n;
	t && (t.api_key ? e.set("x-goog-api-key", t.api_key) : t.access_token && e.set("Authorization", (n = t.access_token).slice(0, 7).toLowerCase() === "bearer " ? n : `Bearer ${n}`));
}
function rm(e) {
	return e.get("authorization") !== null || e.get("x-goog-api-key") !== null;
}
function im(e) {
	return typeof e == "object" && !!e;
}
function am(e) {
	return typeof e == "object" && !!e && "resolveGoogleGenAISecurity" in e && typeof e.resolveGoogleGenAISecurity == "function";
}
function om(e) {
	return e.api_key !== void 0 || e.access_token !== void 0 || e.default_headers !== void 0;
}
function sm() {
	return typeof globalThis.process?.versions?.node == "string";
}
function cm(e) {
	return !e || typeof e != "object" ? !1 : "options" in e ? !!e.options?.fetcher : !0;
}
function lm() {
	return { dispatch(e, t) {
		let n = globalThis[yp];
		if (!n || typeof n.dispatch != "function") throw TypeError("Undici globalDispatcher is not available in this Node.js runtime.");
		return n.dispatch(Object.assign(Object.assign({}, e), {
			headersTimeout: 0,
			bodyTimeout: 0
		}), t);
	} };
}
var um = class extends Error {
	constructor(e, t) {
		let n = e;
		t?.cause && (n += `: ${t.cause}`), super(n, t), this.name = "HTTPClientError", this.cause === void 0 && (this.cause = t?.cause);
	}
}, dm = class extends um {
	constructor() {
		super(...arguments), this.name = "UnexpectedClientError";
	}
}, fm = class extends um {
	constructor() {
		super(...arguments), this.name = "InvalidRequestError";
	}
}, pm = class extends um {
	constructor() {
		super(...arguments), this.name = "RequestAbortedError";
	}
}, mm = class extends um {
	constructor() {
		super(...arguments), this.name = "RequestTimeoutError";
	}
}, hm = class extends um {
	constructor() {
		super(...arguments), this.name = "ConnectionError";
	}
}, gm = class extends Error {
	constructor(e, t) {
		super(e), this.statusCode = t?.response?.status, this.body = t?.body ?? "", this.headers = t?.response?.headers, this.contentType = (t?.response)?.headers.get("content-type") || "", this.rawResponse = t?.response, this.name = "GoogleGenAiError", Object.setPrototypeOf(this, new.target.prototype);
	}
};
function _m(e, t, n, r) {
	return !e || !r ? new b({
		message: n,
		cause: t instanceof Error ? t : void 0
	}) : e === 400 ? new bm(e, t, n, r) : e === 401 ? new xm(e, t, n, r) : e === 403 ? new Sm(e, t, n, r) : e === 404 ? new Cm(e, t, n, r) : e === 409 ? new wm(e, t, n, r) : e === 422 ? new Tm(e, t, n, r) : e === 429 ? new Em(e, t, n, r) : e >= 500 ? new eh(e, t, n, r) : new y(e, t, n, r);
}
y.generate = _m;
var vm = class extends y {
	constructor({ message: e } = {}) {
		super(void 0, void 0, e || "Request was aborted.", void 0);
	}
}, ym = class extends b {
	constructor({ message: e } = {}) {
		super({ message: e || "Request timed out. This is a client-side timeout. You can increase the timeout by setting the `timeout` argument in your request or client http options." });
	}
}, bm = class extends y {}, xm = class extends y {}, Sm = class extends y {}, Cm = class extends y {}, wm = class extends y {}, Tm = class extends y {}, Em = class extends y {}, eh = class extends y {};
function th(e) {
	return typeof e == "object" && e && y.prototype.isPrototypeOf(e) ? e : e instanceof gm || e instanceof Error && typeof e.statusCode == "number" && typeof e.body == "string" ? function(e) {
		let t = ih(e), n = _m(e.statusCode, t, e.message, e.headers);
		return oh(n, "body", e.body), oh(n, "contentType", e.contentType), oh(n, "rawResponse", e.rawResponse), oh(n, "statusCode", e.statusCode), oh(n, "cause", e), n;
	}(e) : e instanceof um || e instanceof Error && nh.has(e.name) ? rh(e) : e;
}
var nh = /* @__PURE__ */ new Set([
	"HTTPClientError",
	"UnexpectedClientError",
	"InvalidRequestError",
	"RequestAbortedError",
	"RequestTimeoutError",
	"ConnectionError"
]);
function rh(e) {
	return e instanceof mm || e.name === "RequestTimeoutError" ? new ym({ message: e.message }) : e instanceof pm || e.name === "RequestAbortedError" ? new vm({ message: e.message }) : (e instanceof hm || e.name, new b({
		message: e.message,
		cause: e
	}));
}
function ih(e) {
	let t = ah(e, "data$");
	if (t && typeof t == "object") return t;
	try {
		let t = JSON.parse(e.body);
		if (t && typeof t == "object") return t;
	} catch {}
	let n = ah(e, "error");
	return n && typeof n == "object" ? n : void 0;
}
function ah(e, t) {
	return e && typeof e == "object" ? e[t] : void 0;
}
function oh(e, t, n) {
	Object.defineProperty(e, t, {
		configurable: !0,
		enumerable: !0,
		value: n,
		writable: !1
	});
}
function sh(e) {
	try {
		return JSON.parse(e);
	} catch {
		return e;
	}
}
function ch(e, t = {}) {
	let n = t.flattened === !0, r = t.sentinel ?? "";
	return new uh(e, (e) => r !== "" && e.data === r ? {
		done: !0,
		value: void 0
	} : n ? {
		done: !1,
		value: e.data == null ? void 0 : sh(e.data)
	} : {
		done: !1,
		value: Object.assign(Object.assign({}, e), { data: e.data == null ? e.data : sh(e.data) })
	}, { dataRequired: t.dataRequired ?? !0 });
}
var lh = function(e, t) {
	let n = new ReadableStream(e, t);
	return Object.setPrototypeOf(n, Object.getPrototypeOf(this)), n;
};
lh.prototype = ReadableStream.prototype;
var uh = class extends lh {
	constructor(e, t, n) {
		let r = e.getReader(), i = /* @__PURE__ */ new Uint8Array(4096), a = 0, o = 0, s = { eventId: void 0 }, c = n?.dataRequired ?? !0;
		super({
			async pull(e) {
				try {
					for (;;) {
						let n = hh(i, a, o);
						if (!n) {
							o = Math.max(0, a - mh + 1);
							let t = await r.read();
							if (t.done) return e.close();
							if (a + t.value.length > i.length) {
								let e = new Uint8Array(Math.max(i.length * 2, a + t.value.length));
								e.set(i.subarray(0, a)), i = e;
							}
							i.set(t.value, a), a += t.value.length;
							continue;
						}
						let l = i.slice(0, n.index);
						if (i.copyWithin(0, n.index + n.length, a), a -= n.index + n.length, i.length > 4096 && a <= i.length >> 2) {
							let e = new Uint8Array(Math.max(4096, a * 2));
							e.set(i.subarray(0, a)), i = e;
						}
						o = 0;
						let u = gh(l, t, s, c);
						if (u && !u.done) return e.enqueue(u.value);
						if (u?.done) return await r.cancel("done"), e.close();
					}
				} catch (t) {
					e.error(t), await r.cancel(t);
				}
			},
			cancel: (e) => r.cancel(e)
		});
	}
	[Symbol.asyncIterator](e) {
		let t = ReadableStream.prototype[Symbol.asyncIterator];
		if (typeof t == "function") return t.call(this, e);
		let n = this.getReader(), r = !1, i = () => {
			r = !0, n.releaseLock();
		}, a = {
			next: async () => {
				if (r) return {
					done: !0,
					value: void 0
				};
				let e = await n.read().catch((e) => {
					throw i(), e;
				});
				return e.done ? (i(), {
					done: !0,
					value: void 0
				}) : {
					done: !1,
					value: e.value
				};
			},
			throw: async (e) => {
				if (r) return {
					done: !0,
					value: void 0
				};
				try {
					await n.cancel(e);
				} finally {
					i();
				}
				return {
					done: !0,
					value: void 0
				};
			},
			return: async () => {
				if (r) return {
					done: !0,
					value: void 0
				};
				try {
					await n.cancel("done");
				} finally {
					i();
				}
				return {
					done: !0,
					value: void 0
				};
			},
			[Symbol.asyncIterator]() {
				return this;
			}
		}, o = Symbol.asyncDispose;
		return o && (a[o] = async () => {
			await a.return?.call(a);
		}), a;
	}
	values(e) {
		return this[Symbol.asyncIterator](e);
	}
}, dh = 13, fh = 10, ph = [
	[
		dh,
		fh,
		dh,
		fh
	],
	[
		dh,
		fh,
		dh
	],
	[
		dh,
		fh,
		fh
	],
	[
		dh,
		dh,
		fh
	],
	[
		fh,
		dh,
		fh
	],
	[dh, dh],
	[fh, dh],
	[fh, fh]
], mh = ph.reduce((e, t) => Math.max(e, t.length), 0);
function hh(e, t, n) {
	for (let r = n; r < t; r++) if (e[r] === dh || e[r] === fh) for (let n of ph) {
		if (r + n.length > t) continue;
		let i = !0;
		for (let t = 0; t < n.length; t++) if (e[r + t] !== n[t]) {
			i = !1;
			break;
		}
		if (i) return {
			index: r,
			length: n.length
		};
	}
	return null;
}
function gh(e, t, n, r) {
	let i = new TextDecoder().decode(e).split(/\r\n|\r|\n/), a = [], o = {}, s = !0;
	for (let e of i) {
		if (!e || e.startsWith(":")) continue;
		s = !1;
		let t = e.indexOf(":"), r = e, i = "";
		t > 0 && (r = e.slice(0, t), i = e[t + 1] === " " ? e.slice(t + 2) : e.slice(t + 1)), r === "data" ? a.push(i) : r === "event" ? o.event = i : r === "id" && !i.includes("\0") ? n.eventId = i : r === "retry" && /^\d+$/.test(i) && (o.retry = Number(i));
	}
	if (!s) {
		if (o.id = n.eventId, a.length) o.data = a.join("\n");
		else if (r) return;
		return t(o);
	}
}
var _h = (e, t) => t == null ? fetch(e) : fetch(e, t), vh = class e {
	constructor(e = {}) {
		this.requestHooks = [], this.requestErrorHooks = [], this.responseHooks = [], this.options = e, this.fetcher = e.fetcher || _h;
	}
	async request(e) {
		let t = e;
		for (let e of this.requestHooks) {
			let n = await e(t);
			n && (t = n);
		}
		try {
			let e = await this.fetcher(t);
			for (let n of this.responseHooks) await n(e, t);
			return e;
		} catch (e) {
			for (let n of this.requestErrorHooks) await n(e, t);
			throw e;
		}
	}
	addHook(...e) {
		if (e[0] === "beforeRequest") this.requestHooks.push(e[1]);
		else if (e[0] === "requestError") this.requestErrorHooks.push(e[1]);
		else if (e[0] === "response") this.responseHooks.push(e[1]);
		else throw Error(`Invalid hook type: ${e[0]}`);
		return this;
	}
	removeHook(...e) {
		let t;
		if (e[0] === "beforeRequest") t = this.requestHooks;
		else if (e[0] === "requestError") t = this.requestErrorHooks;
		else if (e[0] === "response") t = this.responseHooks;
		else throw Error(`Invalid hook type: ${e[0]}`);
		let n = t.findIndex((t) => t === e[1]);
		return n >= 0 && t.splice(n, 1), this;
	}
	clone() {
		let t = new e(this.options);
		return t.requestHooks = this.requestHooks.slice(), t.requestErrorHooks = this.requestErrorHooks.slice(), t.responseHooks = this.responseHooks.slice(), t;
	}
}, yh = /\s*;\s*/g;
function bh(e, t) {
	if (t === "*") return !0;
	let n = e.headers.get("content-type")?.trim() || "application/octet-stream";
	n = n.toLowerCase();
	let [r = "", ...i] = t.toLowerCase().trim().split(yh);
	if (r.split("/").length !== 2) return !1;
	let [a = "", ...o] = n.split(yh), [s = "", c = ""] = a.split("/");
	if (!s || !c || r !== "*/*" && a !== r && `${s}/*` !== r && `*/${c}` !== r || o.length < i.length) return !1;
	let l = new Set(o);
	for (let e of i) if (!l.has(e)) return !1;
	return !0;
}
var xh = /* @__PURE__ */ RegExp("^[0-9]xx$", "i");
function R(e, t) {
	let n = `${e.status}`, r = Array.isArray(t) ? t : [t];
	return r.length ? r.some((e) => {
		let t = `${e}`;
		if (t === "default") return !0;
		if (!xh.test(`${t}`)) return t === n;
		let r = t.charAt(0);
		if (!r) throw Error("Invalid status code range");
		let i = n.charAt(0);
		if (!i) throw Error(`Invalid response status code: ${n}`);
		return i === r;
	}) : !1;
}
function Sh(e, t, n) {
	return R(e, t) && bh(e, n);
}
function Ch(e) {
	if (typeof e != "object" || !e) return !1;
	let t = e instanceof TypeError && e.message.toLowerCase().startsWith("failed to fetch"), n = e instanceof TypeError && e.message.toLowerCase().startsWith("fetch failed"), r = "name" in e && e.name === "ConnectionError", i = "code" in e && typeof e.code == "string" && e.code.toLowerCase() === "econnreset";
	return t || n || i || r;
}
function wh(e) {
	if (typeof e != "object" || !e) return !1;
	let t = "name" in e && e.name === "TimeoutError", n = "code" in e && e.code === 23, r = "code" in e && typeof e.code == "string" && e.code.toLowerCase() === "econnaborted";
	return t || n || r;
}
function Th(e) {
	if (typeof e != "object" || !e) return !1;
	let t = "name" in e && e.name === "AbortError", n = "code" in e && e.code === 20, r = "code" in e && typeof e.code == "string" && e.code.toLowerCase() === "econnaborted";
	return t || n || r;
}
function Eh(e) {
	let t = new xp();
	e.registerBeforeCreateRequestHook(t), e.registerBeforeRequestHook(t);
}
var eg = class {
	constructor() {
		this.sdkInitHooks = [], this.beforeCreateRequestHooks = [], this.beforeRequestHooks = [], this.afterSuccessHooks = [], this.afterErrorHooks = [];
		for (let e of []) "sdkInit" in e && this.registerSDKInitHook(e), "beforeCreateRequest" in e && this.registerBeforeCreateRequestHook(e), "beforeRequest" in e && this.registerBeforeRequestHook(e), "afterSuccess" in e && this.registerAfterSuccessHook(e), "afterError" in e && this.registerAfterErrorHook(e);
		Eh(this);
	}
	registerSDKInitHook(e) {
		this.sdkInitHooks.push(e);
	}
	registerBeforeCreateRequestHook(e) {
		this.beforeCreateRequestHooks.push(e);
	}
	registerBeforeRequestHook(e) {
		this.beforeRequestHooks.push(e);
	}
	registerAfterSuccessHook(e) {
		this.afterSuccessHooks.push(e);
	}
	registerAfterErrorHook(e) {
		this.afterErrorHooks.push(e);
	}
	sdkInit(e) {
		return this.sdkInitHooks.reduce((e, t) => t.sdkInit(e), e);
	}
	beforeCreateRequest(e, t) {
		let n = t;
		for (let t of this.beforeCreateRequestHooks) n = t.beforeCreateRequest(e, n);
		return n;
	}
	async beforeRequest(e, t) {
		let n = t;
		for (let t of this.beforeRequestHooks) n = await t.beforeRequest(e, n);
		return n;
	}
	async afterSuccess(e, t) {
		let n = t;
		for (let t of this.afterSuccessHooks) n = await t.afterSuccess(e, n);
		return n;
	}
	async afterError(e, t, n) {
		let r = t, i = n;
		for (let t of this.afterErrorHooks) {
			let n = await t.afterError(e, r, i);
			r = n.response, i = n.error;
		}
		return {
			response: r,
			error: i
		};
	}
};
function tg(e) {
	return {
		ok: !0,
		value: e
	};
}
function ng(e) {
	return {
		ok: !1,
		error: e
	};
}
function rg(e) {
	return btoa(String.fromCodePoint(...e));
}
function ig(e) {
	return rg(function(e) {
		return new TextEncoder().encode(e);
	}(e));
}
function ag(...e) {
	let t = [];
	for (let n of e) n && t.push(n);
	switch (t.length) {
		case 0:
		case 1: return t[0] || null;
		default: return "any" in AbortSignal && typeof AbortSignal.any == "function" ? AbortSignal.any(t) : og(t);
	}
}
function og(e) {
	let t = new AbortController(), n = t.signal;
	if (!e.length) return t.signal;
	if (e.length === 1) return e[0] || t.signal;
	for (let t of e) if (t.aborted) return t;
	function r() {
		t.abort(this.reason), a();
	}
	let i = [];
	function a() {
		for (let e of i) {
			let t = e.deref();
			t && t.removeEventListener("abort", r);
		}
	}
	for (let t of e) i.push(new WeakRef(t)), t.addEventListener("abort", r);
	return n;
}
function z(e) {
	let t = {};
	for (let [n, r] of Object.entries(e)) r !== void 0 && (t[n] = r);
	return t;
}
function sg(e) {
	if (typeof e != "object" || !e || Object.prototype.toString.call(e) !== "[object Object]") return !1;
	let t = Object.getPrototypeOf(e);
	if (t === null || t === Object.prototype) return !0;
	try {
		return Object.getPrototypeOf(t) === null;
	} catch {
		return !1;
	}
}
var cg = /%(2[46bcf]|3[abd]|40|5[bd])/gi, lg = /%(2[46bcf]|3[abdf]|40|5[bd])/gi;
function ug(e, t) {
	return dg(e, t === "percentExceptReserved" ? "percent" : t);
}
function dg(e, t, n = lg) {
	switch (t) {
		case "percent": return encodeURIComponent(e);
		case "percentExceptReserved": return encodeURIComponent(e).replace(n, (e) => decodeURIComponent(e));
		default: return e;
	}
}
var fg = function(e) {
	return (t, n, r) => {
		let i = "", a = r?.explode ? pg(t, n) : [[t, n]];
		if (a.every(([e, t]) => t == null)) return;
		let o = (e) => dg(e, r?.charEncoding), s = (e) => o(mg(e)), c = o(e);
		return a.forEach(([e, t]) => {
			let n = "", a = null;
			t != null && (a = Array.isArray(t) ? gg(t, (e) => `${s(e)}`)?.join(c) : sg(t) ? _g(Object.entries(t), ([e, t]) => `${o(e)}${c}${s(t)}`)?.join(c) : `${s(t)}`) != null && (n = `${ug(e, r?.charEncoding)}=${a}`) && n !== "=" && (i += `&${n}`);
		}), i.slice(1);
	};
}(",");
function B(e, t, n) {
	if (t === void 0) return;
	let r = ((e) => dg(e, n?.charEncoding))(JSON.stringify(t, hg));
	return n?.explode ? r : `${ug(e, n?.charEncoding)}=${r}`;
}
var V = (e, t, n) => {
	let r = "", i = n?.explode ? pg(e, t) : [[e, t]];
	if (i.every(([e, t]) => t == null)) return;
	let a = (e) => dg(e, n?.charEncoding, cg), o = (e) => a(mg(e));
	return i.forEach(([e, i]) => {
		let s = "";
		i != null && (s = Array.isArray(i) ? gg(i, (e) => `${o(e)}`)?.join(",") : sg(i) ? _g(Object.entries(i), ([e, t]) => `,${a(e)},${o(t)}`)?.join("").slice(1) : `${n?.explode && sg(t) ? `${e}=` : ""}${o(i)}`, r += s ? `,${s}` : "");
	}), r.slice(1);
};
function pg(e, t) {
	return Array.isArray(t) ? t.map((t) => [e, t]) : sg(t) ? Object.entries(t ?? {}).map(([e, t]) => [e, t]) : [[e, t]];
}
function mg(e) {
	return e == null ? "" : e instanceof Date ? e.toISOString() : e instanceof Uint8Array ? rg(e) : typeof e == "object" ? JSON.stringify(e, hg) : `${e}`;
}
function hg(e, t) {
	return t instanceof Uint8Array ? rg(t) : t;
}
function gg(e, t) {
	let n = e.reduce((e, n) => {
		if (n == null) return e;
		let r = t(n);
		return r == null || e.push(r), e;
	}, []);
	return n.length ? n : null;
}
function _g(e, t) {
	let n = [];
	for (let [r, i] of e) {
		if (i == null) continue;
		let e = t([r, i]);
		e != null && n.push(e);
	}
	return n.length ? n : null;
}
function vg(...e) {
	return e.filter(Boolean).join("&");
}
var H = function(e) {
	return function(t, n) {
		let r = Object.assign(Object.assign({}, n), {
			explode: n?.explode ?? !0,
			charEncoding: n?.charEncoding ?? "percent"
		}), i = new Set(n?.allowEmptyValue ?? []);
		return vg(...Object.entries(t).map(([t, n]) => i.has(t) && (n == null || n === "" || Array.isArray(n) && n.length === 0) ? `${encodeURIComponent(t)}=` : e(t, n, r)));
	};
}(fg), yg = {
	initialInterval: 500,
	maxInterval: 6e4,
	exponent: 1.5,
	maxElapsedTime: 36e5
}, bg = class e extends Error {
	constructor(t, n) {
		let r = t;
		n?.cause && (r += `: ${n.cause}`), super(r, n), this.name = "PermanentError", this.cause === void 0 && (this.cause = n?.cause), Object.setPrototypeOf(this, e.prototype);
	}
}, xg = class e extends Error {
	constructor(t, n) {
		super(t), this.response = n, this.name = "TemporaryError", Object.setPrototypeOf(this, e.prototype);
	}
};
async function Sg(e, t) {
	switch (t.config.strategy) {
		case "backoff": return Eg(Cg(e, {
			statusCodes: t.statusCodes,
			retryConnectionErrors: !!t.config.retryConnectionErrors
		}), t.config.backoff ?? yg);
		case "attempt-count-backoff": return e_(Cg(e, {
			statusCodes: t.statusCodes,
			retryConnectionErrors: !!t.config.retryConnectionErrors
		}), Object.assign(Object.assign({}, yg), t.config.backoff), t.config);
		default: return await e(0);
	}
}
function Cg(e, t) {
	return async (n) => {
		try {
			let r = await e(n);
			if (Tg(r, t.statusCodes)) throw new xg("Response failed with retryable status code", r);
			return r;
		} catch (e) {
			throw e instanceof xg || t.retryConnectionErrors && (wh(e) || Ch(e)) ? e : new bg("Permanent error", { cause: e });
		}
	};
}
var wg = /* @__PURE__ */ RegExp("^[0-9]xx$", "i");
function Tg(e, t) {
	let n = `${e.status}`;
	return t.some((e) => {
		if (!wg.test(e)) return e === n;
		let t = e.charAt(0);
		if (!t) throw Error("Invalid status code range");
		let r = n.charAt(0);
		if (!r) throw Error(`Invalid response status code: ${n}`);
		return r === t;
	});
}
async function Eg(e, t) {
	let { maxElapsedTime: n, initialInterval: r, exponent: i, maxInterval: a } = t, o = Date.now(), s = 0;
	for (;;) try {
		return await e(s);
	} catch (e) {
		if (e instanceof bg) throw e.cause;
		if (Date.now() - o > n) {
			if (e instanceof xg) return e.response;
			throw e;
		}
		let t = 0;
		e instanceof xg && (t = t_(e.response)), t <= 0 && (t = r * s ** +i + Math.random() * 1e3), await n_(Math.min(t, a)), s++;
	}
}
async function e_(e, t, n) {
	let r = 0;
	for (;;) try {
		return await e(r);
	} catch (e) {
		if (e instanceof bg) throw e.cause;
		if (r >= n.maxRetries) {
			if (e instanceof xg) return e.response;
			throw e;
		}
		let i = 0;
		e instanceof xg && (i = t_(e.response)), i <= 0 && (i = t.initialInterval * t.exponent ** +r * (1 - Math.random() * .25)), await n_(Math.min(i, t.maxInterval)), r++;
	}
}
function t_(e) {
	let t = e.headers.get("retry-after-ms");
	if (t) {
		let e = Number(t);
		if (Number.isFinite(e) && e >= 0) return e;
	}
	let n = e.headers.get("retry-after") || "";
	if (!n) return 0;
	let r = Number(n);
	if (Number.isInteger(r)) return r * 1e3;
	let i = Date.parse(n);
	if (Number.isInteger(i)) {
		let e = i - Date.now();
		return e > 0 ? Math.ceil(e) : 0;
	}
	return 0;
}
async function n_(e) {
	return new Promise((t) => setTimeout(t, e));
}
function U(e, t) {
	try {
		return tg(dp(e, { rejectDotSegments: !0 })(t));
	} catch (e) {
		return ng(new fm(e instanceof Error ? e.message : String(e)));
	}
}
var r_ = typeof globalThis > "u" ? null : globalThis, i_ = typeof r_ == "object" && !!r_ && "importScripts" in r_ && typeof r_.importScripts == "function" || typeof navigator < "u" && "serviceWorker" in navigator || typeof window == "object" && window.document !== void 0, a_ = class {
	constructor(e = {}) {
		let t = e;
		this._hooks = typeof t == "object" && t && "hooks" in t && t.hooks instanceof eg ? t.hooks : new eg();
		let n = new vh();
		e.http_client = e.http_client || n, e = this._hooks.sdkInit(e);
		let r = pp(e);
		r && (r.pathname = r.pathname.replace(/\/+$/, "") + "/"), this._baseURL = r, this._httpClient = e.http_client || n, this._options = Object.assign(Object.assign({}, _p(e)), { hooks: this._hooks }), this._logger = this._options.debug_logger, !this._logger && gp().GOOGLE_GENAI_DEBUG && (this._logger = console);
	}
	_createRequest(e, t, n) {
		let { method: r, path: i, query: a, headers: o, security: s } = t, c = t.baseURL ?? this._baseURL;
		if (!c) return ng(new fm("No base URL provided for operation"));
		let l = new URL(c), u;
		i ? (l.pathname = l.pathname.replace(/\/+$/, "") + "/", !(u = new URL(i, l)).search && l.search && (u.search = l.search)) : u = l, u.hash = "";
		let d = (e, t) => {
			if (!t) return e;
			let n = new Set(t.split("&").filter((e) => e !== "").map((e) => e.split("=")[0] ?? ""));
			return [...e.split("&").filter((e) => e !== "" && !n.has(e.split("=")[0] ?? "")), t].join("&");
		}, f = (e) => Object.entries(e).map(([e, t]) => {
			if (t == null) return;
			let n = sg(t) ? JSON.stringify(t) : t;
			return fg(e, n, {
				explode: Array.isArray(n),
				charEncoding: "percent"
			});
		}).filter((e) => e !== void 0).join("&"), p = [
			a || "",
			f(n?.extra_query || {}),
			f(s?.queryParams || {})
		].reduce(d, u.search.slice(1));
		p && (u.search = `?${p}`);
		let m = new Headers(o), h = s?.basic.username, g = s?.basic.password;
		if (h != null || g != null) {
			let e = ig([h || "", g || ""].join(":"));
			m.set("Authorization", `Basic ${e}`);
		}
		let _ = new Headers(s?.headers || {});
		for (let [e, t] of _) m.set(e, t);
		let v = m.get("cookie") || "";
		for (let [e, t] of Object.entries(s?.cookies || {})) v += `; ${e}=${t}`;
		v = v.startsWith("; ") ? v.slice(2) : v, m.set("cookie", v);
		let y = new Headers(n?.headers ?? n?.fetch_options?.headers);
		for (let [e, t] of y) m.set(e, t);
		i_ || m.set(t.uaHeader ?? "user-agent", t.userAgent ?? mp.userAgent);
		let b = t.body, x = Object.fromEntries(Object.entries(n?.extra_body || {}).filter(([, e]) => e !== void 0));
		if (Object.keys(x).length > 0) {
			let e = new Headers(o).get("content-type") || "", t;
			if (!/^(application|text)\/([^+]+\+)*json/.test(e) || typeof b != "string" && b != null) return ng(new fm("extra_body can only be merged into JSON object request bodies"));
			try {
				t = b ? JSON.parse(b) : {};
			} catch (e) {
				return ng(new fm("extra_body can only be merged into JSON object request bodies", { cause: e }));
			}
			if (!sg(t)) return ng(new fm("extra_body can only be merged into JSON object request bodies"));
			b = JSON.stringify(Object.assign(Object.assign({}, t), x)), m.delete("content-length");
		}
		let S = Object.assign(Object.assign({}, n?.fetch_options), n), C;
		!S?.signal && t.timeout_ms != null && t.timeout_ms > 0 && (e.timeout_ms = t.timeout_ms), t.body instanceof ReadableStream && Object.assign(S, { duplex: "half" });
		try {
			C = this._hooks.beforeCreateRequest(e, {
				url: u,
				options: Object.assign(Object.assign({}, S), {
					body: b ?? null,
					headers: m,
					method: r
				})
			});
		} catch (e) {
			return ng(new dm("Create request hook failed to execute", { cause: e }));
		}
		return tg(new Request(C.url, C.options));
	}
	async _do(e, t) {
		let { context: n, isErrorStatusCode: r } = t, i = n.timeout_ms;
		return Sg(async () => {
			let t = e.clone(), a = t;
			if (i != null && i > 0) {
				let e = AbortSignal.timeout(i), n = ag(t.signal, e) ?? e;
				a = new Request(t, { signal: n });
			}
			let o = await this._hooks.beforeRequest(n, a);
			await c_(this._logger, o).catch((e) => this._logger?.log("Failed to log request:", e));
			let s = await this._httpClient.request(o);
			try {
				if (r(s.status)) {
					let e = await this._hooks.afterError(n, s, null);
					if (e.error) throw e.error;
					s = e.response || s;
				} else s = await this._hooks.afterSuccess(n, s);
			} finally {
				await l_(this._logger, s, o).catch((e) => this._logger?.log("Failed to log response:", e));
			}
			return s;
		}, {
			config: t.retryConfig,
			statusCodes: t.retryCodes
		}).then((e) => tg(e), (e) => {
			switch (!0) {
				case Th(e): return ng(new pm("Request aborted by client", { cause: e }));
				case wh(e): return ng(new mm("Request timed out", { cause: e }));
				case Ch(e): return ng(new hm("Unable to make request", { cause: e }));
				default: return ng(new dm("Unexpected HTTP client error", { cause: e }));
			}
		});
	}
}, o_ = /^(application|text)\/([^+]+\+)*json.*/, s_ = /^(application|text)\/([^+]+\+)*(jsonl|x-ndjson)\b.*/;
async function c_(e, t) {
	if (!e) return;
	let n = t.headers.get("content-type"), r = n?.split(";")[0] || "";
	e.group(`> Request: ${t.method} ${t.url}`), e.group("Headers:");
	for (let [n, r] of t.headers.entries()) e.log(`${n}: ${r}`);
	switch (e.groupEnd(), e.group("Body:"), !0) {
		case o_.test(r):
			e.log(await t.clone().json());
			break;
		case r.startsWith("text/"):
			e.log(await t.clone().text());
			break;
		case r === "multipart/form-data": {
			let n = await t.clone().formData();
			for (let [t, r] of n) {
				let n = r instanceof Blob ? "<Blob>" : r;
				e.log(`${t}: ${n}`);
			}
			break;
		}
		default: e.log(`<${n}>`);
	}
	e.groupEnd(), e.groupEnd();
}
async function l_(e, t, n) {
	if (!e) return;
	let r = t.headers.get("content-type"), i = r?.split(";")[0] || "";
	e.group(`< Response: ${n.method} ${n.url}`), e.log("Status Code:", t.status, t.statusText), e.group("Headers:");
	for (let [n, r] of t.headers.entries()) e.log(`${n}: ${r}`);
	switch (e.groupEnd(), e.group("Body:"), !0) {
		case bh(t, "application/json") || o_.test(i) && !s_.test(i):
			e.log(await t.clone().json());
			break;
		case bh(t, "application/jsonl") || s_.test(i):
		case bh(t, "text/event-stream"):
			e.log(`<${r}>`);
			break;
		case bh(t, "text/*"):
			e.log(await t.clone().text());
			break;
		case bh(t, "multipart/form-data"): {
			let n = await t.clone().formData();
			for (let [t, r] of n) {
				let n = r instanceof Blob ? "<Blob>" : r;
				e.log(`${t}: ${n}`);
			}
			break;
		}
		default: e.log(`<${r}>`);
	}
	e.groupEnd(), e.groupEnd();
}
var u_ = class extends gm {
	constructor(e, t) {
		e && (e += ": "), e += `Status ${t.response.status}`;
		let n = t.response.headers.get("content-type") || "\"\"";
		n !== "application/json" && (e += ` Content-Type ${n.includes(" ") ? `"${n}"` : n}`);
		let r = t.body || "\"\"";
		e += r.length > 100 ? "\n" : ". ";
		let i = r;
		r.length > 1e4 && (i = `${r.substring(0, 1e4)}...and ${r.length - 1e4} more chars`), e += `Body: ${i}`, e = e.trim(), super(e, t), this.name = "GoogleGenAiDefaultError", Object.setPrototypeOf(this, new.target.prototype);
	}
}, d_ = {
	jsonl: "application/jsonl",
	json: "application/json",
	text: "text/plain",
	bytes: "application/octet-stream",
	stream: "application/octet-stream",
	sse: "text/event-stream",
	nil: "*",
	fail: "*"
};
function f_(e, t, n) {
	return Object.assign(Object.assign({}, n), {
		err: !0,
		enc: "json",
		codes: e,
		errorClass: t
	});
}
function W(e, t) {
	return Object.assign(Object.assign({}, t), {
		enc: "json",
		codes: e
	});
}
function p_(e, t, n) {
	return Object.assign(Object.assign(Object.assign({}, n), {
		enc: "sse",
		codes: e
	}), t ? { sse: t } : {});
}
function m_(e, t) {
	return Object.assign(Object.assign({}, t), {
		enc: "nil",
		codes: e
	});
}
function G(e) {
	return {
		enc: "fail",
		codes: e
	};
}
function K(...e) {
	return async function(t, n, r) {
		let i, a;
		for (let n of e) {
			let { codes: e } = n, r = "ctype" in n ? n.ctype : d_[n.enc];
			if (r && Sh(t, e, r) || !r && R(t, e)) {
				a = n;
				break;
			}
		}
		if (!a) return [{
			ok: !1,
			error: new u_("Unexpected Status or Content-Type", {
				response: t,
				request: n,
				body: await t.text().catch(() => "")
			})
		}, i];
		let o = a.enc, s = "";
		switch (o) {
			case "json":
				s = await t.text();
				try {
					i = JSON.parse(s);
				} catch (e) {
					if (!("err" in a)) throw e;
					i = s;
				}
				break;
			case "jsonl":
				i = t.body;
				break;
			case "bytes":
				i = new Uint8Array(await t.arrayBuffer());
				break;
			case "stream":
				i = t.body;
				break;
			case "text":
				i = s = await t.text();
				break;
			case "sse":
				if (t.body) {
					let e = "sse" in a && a.sse || {};
					i = ch(t.body, e);
				} else i = null;
				break;
			case "nil":
				s = await t.text(), i = void 0;
				break;
			case "fail":
				i = s = await t.text();
				break;
			default: throw Error(`Unsupported response type: ${o}`);
		}
		if (a.enc === "fail") return [{
			ok: !1,
			error: new u_("API error occurred", {
				request: n,
				response: t,
				body: s
			})
		}, i];
		let c = a.key || r?.resultKey, l, u = a.hdrs ? { headers: g_(t.headers) } : null;
		return l = "err" in a ? Object.assign(Object.assign(Object.assign({}, r?.extraFields), u), sg(i) ? i : null) : c ? Object.assign(Object.assign(Object.assign({}, r?.extraFields), u), { [c]: i }) : a.hdrs ? Object.assign(Object.assign(Object.assign({}, r?.extraFields), u), sg(i) ? i : null) : i, "err" in a ? [{
			ok: !1,
			error: a.errorClass ? new a.errorClass(l, {
				request: n,
				response: t,
				body: s
			}) : l
		}, i] : [{
			ok: !0,
			value: l
		}, i];
	};
}
var h_ = /, */;
function g_(e) {
	let t = {};
	for (let [n, r] of e.entries()) t[n] = r.split(h_);
	return t;
}
var __ = {
	Incomplete: "incomplete",
	UnrecognisedSecurityType: "unrecognized_security_type"
}, v_ = class e extends Error {
	constructor(e, t) {
		super(t), this.code = e, this.name = "SecurityError";
	}
	static incomplete() {
		return new e(__.Incomplete, "Security requirements not met in order to perform the operation");
	}
	static unrecognizedType(t) {
		return new e(__.UnrecognisedSecurityType, `Unrecognised security type: ${t}`);
	}
};
function y_(...e) {
	let t = {
		basic: {},
		headers: {},
		queryParams: {},
		cookies: {},
		oauth2: { type: "none" }
	}, n = e.find((e) => e.every((e) => {
		if (e.value == null) return !1;
		if (e.type === "http:basic") return e.value.username != null || e.value.password != null;
		if (e.type === "http:custom") return null;
		if (e.type === "oauth2:password") return typeof e.value == "string" && !!e.value;
		if (e.type === "oauth2:client_credentials") return typeof e.value == "string" ? !!e.value : e.value.client_id != null || e.value.client_secret != null;
		if (typeof e.value == "string") return !!e.value;
		throw Error(`Unrecognized security type: ${e.type} (value type: ${typeof e.value})`);
	}));
	return n == null ? null : (n.forEach((e) => {
		if (e.value == null) return;
		let { type: n } = e;
		switch (n) {
			case "apiKey:header":
				t.headers[e.fieldName] = e.value;
				break;
			case "apiKey:query":
				t.queryParams[e.fieldName] = e.value;
				break;
			case "apiKey:cookie":
				t.cookies[e.fieldName] = e.value;
				break;
			case "http:basic":
				b_(t, e);
				break;
			case "http:custom": break;
			case "http:bearer":
			case "oauth2":
			case "oauth2:password":
				x_(t, e);
				break;
			case "oauth2:client_credentials": break;
			case "openIdConnect":
				x_(t, e);
				break;
			default: throw v_.unrecognizedType(n);
		}
	}), t);
}
function b_(e, t) {
	t.value != null && (e.basic = t.value);
}
function x_(e, t) {
	if (typeof t.value != "string" || !t.value) return;
	let n = t.value;
	n.slice(0, 7).toLowerCase() !== "bearer " && (n = `Bearer ${n}`), t.fieldName !== void 0 && (e.headers[t.fieldName] = n);
}
function q(e, t) {
	return y_([
		{
			fieldName: "accessToken",
			type: "http:custom",
			value: e?.access_token ?? gp().GOOGLE_GENAI_ACCESS_TOKEN
		},
		{
			fieldName: "apiKey",
			type: "http:custom",
			value: e?.api_key ?? gp().GOOGLE_GENAI_API_KEY
		},
		{
			fieldName: "defaultHeaders",
			type: "http:custom",
			value: e?.default_headers
		}
	]);
}
async function J(e) {
	if (e != null) return typeof e == "function" ? e() : e;
}
var S_, Y = class e {
	constructor(e, t) {
		this[S_] = "APIPromise", this._promise = e instanceof Promise ? e : Promise.resolve(e), this._unwrapped = e instanceof Promise ? null : Promise.resolve(e[0]), this._callSource = t ?? null;
	}
	_getUnwrapped() {
		return this._unwrapped ??= this._promise.then(([e]) => e);
	}
	then(e, t) {
		return this._promise.then(e ? ([t]) => e(t) : void 0, t);
	}
	catch(e) {
		return this._getUnwrapped().catch(e);
	}
	finally(e) {
		return this._getUnwrapped().finally(e);
	}
	$inspect() {
		return this._promise;
	}
	asResponse() {
		return (this._callSource ??= this._promise.then(([, e]) => e)).then((e) => {
			if (!e.response) throw Error("APIPromise.asResponse: response unavailable");
			return e.response;
		});
	}
	async withResponse() {
		let [[e], t] = await Promise.all([this._promise, this.asResponse()]);
		return {
			data: e,
			response: t
		};
	}
	_thenUnwrap(t) {
		let n = this._promise.then(([e, n]) => [t(e), n]);
		return n.catch(() => {}), new e(n, this._callSource ?? void 0);
	}
};
S_ = Symbol.toStringTag;
function X(e) {
	let t = e.$inspect(), n = t.then(([e, t]) => {
		if (!e.ok) throw e.error;
		return [e.value, t];
	}), r = t.then(([e, t]) => {
		if (!e.ok && !t.response?.ok) throw e.error;
		return t;
	});
	return n.catch(() => {}), r.catch(() => {}), new Y(n, r);
}
function C_(e, t, n, r) {
	return new Y(w_(e, t, n, r));
}
async function w_(e, t, n, r) {
	let i = {
		body: t,
		api_version: n
	}, a = B("body", i.body, { explode: !0 }), o = U("/{api_version}/agents", { api_version: V("api_version", i.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), l = q(await J(e._options.security)), u = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "CreateAgent",
		o_auth2_scopes: null,
		resolved_security: l,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, d = e._createRequest(u, {
		security: l,
		method: "POST",
		baseURL: r?.server_url,
		path: s,
		headers: c,
		body: a,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!d.ok) return [d, { status: "invalid" }];
	let f = d.value, p = await e._do(f, {
		context: u,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: u.retry_config,
		retryCodes: u.retry_codes
	});
	if (!p.ok) return [p, {
		status: "request-error",
		request: f
	}];
	let m = p.value, [h] = await K(G("4XX"), G("5XX"), W("default"))(m, f);
	return h.ok, [h, {
		status: "complete",
		request: f,
		response: m
	}];
}
function T_(e, t, n, r) {
	return new Y(E_(e, t, n, r));
}
async function E_(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/agents/{agentsId}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		agentsId: V("agentsId", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "DeleteAgent",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "DELETE",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function e1(e, t, n, r) {
	return new Y(t1(e, t, n, r));
}
async function t1(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/agents/{agentsId}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		agentsId: V("agentsId", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "GetAgent",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "GET",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function n1(e, t, n, r, i, a) {
	return new Y(r1(e, t, n, r, i, a));
}
async function r1(e, t, n, r, i, a) {
	let o = {
		api_version: t,
		page_size: n,
		page_token: r,
		template: i
	}, s = U("/{api_version}/agents", { api_version: V("api_version", o?.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!s.ok) return [s, { status: "invalid" }];
	let c = s.value, l = H({
		page_size: o?.page_size,
		page_token: o?.page_token,
		template: o?.template
	}), u = new Headers(z({ Accept: "application/json" })), d = q(await J(e._options.security)), f = {
		options: e._options,
		base_url: a?.server_url ?? e._baseURL ?? "",
		operation_id: "ListAgents",
		o_auth2_scopes: null,
		resolved_security: d,
		security_source: e._options.security,
		retry_config: a?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: a?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, p = e._createRequest(f, {
		security: d,
		method: "GET",
		baseURL: a?.server_url,
		path: c,
		headers: u,
		query: l,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: a?.timeout_ms || e._options.timeout_ms || -1
	}, a);
	if (!p.ok) return [p, { status: "invalid" }];
	let m = p.value, h = await e._do(m, {
		context: f,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: f.retry_config,
		retryCodes: f.retry_codes
	});
	if (!h.ok) return [h, {
		status: "request-error",
		request: m
	}];
	let g = h.value, [_] = await K(G("4XX"), G("5XX"), W("default"))(g, m);
	return _.ok, [_, {
		status: "complete",
		request: m,
		response: g
	}];
}
function i1(e, t, n, r, i, a) {
	return new Y(a1(e, t, n, r, i, a));
}
async function a1(e, t, n, r, i, a) {
	let o = {
		id: t,
		body: n,
		api_version: r,
		update_mask: i
	}, s = B("body", o.body, { explode: !0 }), c = U("/{api_version}/agents/{agentsId}", {
		api_version: V("api_version", o.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		agentsId: V("agentsId", o.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!c.ok) return [c, { status: "invalid" }];
	let l = c.value, u = H({ update_mask: o.update_mask }), d = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), f = q(await J(e._options.security)), p = {
		options: e._options,
		base_url: a?.server_url ?? e._baseURL ?? "",
		operation_id: "UpdateAgent",
		o_auth2_scopes: null,
		resolved_security: f,
		security_source: e._options.security,
		retry_config: a?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: a?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, m = e._createRequest(p, {
		security: f,
		method: "PATCH",
		baseURL: a?.server_url,
		path: l,
		headers: d,
		query: u,
		body: s,
		userAgent: e._options.user_agent,
		timeout_ms: a?.timeout_ms || e._options.timeout_ms || -1
	}, a);
	if (!m.ok) return [m, { status: "invalid" }];
	let h = m.value, g = await e._do(h, {
		context: p,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: p.retry_config,
		retryCodes: p.retry_codes
	});
	if (!g.ok) return [g, {
		status: "request-error",
		request: h
	}];
	let _ = g.value, [v] = await K(G("4XX"), G("5XX"), W("default"))(_, h);
	return v.ok, [v, {
		status: "complete",
		request: h,
		response: _
	}];
}
function o1(e, t, n, r) {
	return new Y(s1(e, t, n, r));
}
async function s1(e, t, n, r) {
	let i = {
		body: t,
		api_version: n
	}, a = B("body", i.body, { explode: !0 }), o = U("/{api_version}/agents/templates", { api_version: V("api_version", i.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), l = q(await J(e._options.security)), u = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "CreateAgentTemplate",
		o_auth2_scopes: null,
		resolved_security: l,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, d = e._createRequest(u, {
		security: l,
		method: "POST",
		baseURL: r?.server_url,
		path: s,
		headers: c,
		body: a,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!d.ok) return [d, { status: "invalid" }];
	let f = d.value, p = await e._do(f, {
		context: u,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: u.retry_config,
		retryCodes: u.retry_codes
	});
	if (!p.ok) return [p, {
		status: "request-error",
		request: f
	}];
	let m = p.value, [h] = await K(G("4XX"), G("5XX"), W("default"))(m, f);
	return h.ok, [h, {
		status: "complete",
		request: f,
		response: m
	}];
}
function c1(e, t, n, r) {
	return new Y(l1(e, t, n, r));
}
async function l1(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/agents/templates/{templatesId}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		templatesId: V("templatesId", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "DeleteAgentTemplate",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "DELETE",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function u1(e, t, n, r) {
	return new Y(d1(e, t, n, r));
}
async function d1(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/agents/templates/{templatesId}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		templatesId: V("templatesId", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "GetAgentTemplate",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "GET",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function f1(e, t, n, r, i) {
	return new Y(p1(e, t, n, r, i));
}
async function p1(e, t, n, r, i) {
	let a = {
		api_version: t,
		page_size: n,
		page_token: r
	}, o = U("/{api_version}/agents/templates", { api_version: V("api_version", a?.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = H({
		page_size: a?.page_size,
		page_token: a?.page_token
	}), l = new Headers(z({ Accept: "application/json" })), u = q(await J(e._options.security)), d = {
		options: e._options,
		base_url: i?.server_url ?? e._baseURL ?? "",
		operation_id: "ListAgentTemplates",
		o_auth2_scopes: null,
		resolved_security: u,
		security_source: e._options.security,
		retry_config: i?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: i?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, f = e._createRequest(d, {
		security: u,
		method: "GET",
		baseURL: i?.server_url,
		path: s,
		headers: l,
		query: c,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: i?.timeout_ms || e._options.timeout_ms || -1
	}, i);
	if (!f.ok) return [f, { status: "invalid" }];
	let p = f.value, m = await e._do(p, {
		context: d,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: d.retry_config,
		retryCodes: d.retry_codes
	});
	if (!m.ok) return [m, {
		status: "request-error",
		request: p
	}];
	let h = m.value, [g] = await K(G("4XX"), G("5XX"), W("default"))(h, p);
	return g.ok, [g, {
		status: "complete",
		request: p,
		response: h
	}];
}
function m1(e, t, n, r, i, a) {
	return new Y(h1(e, t, n, r, i, a));
}
async function h1(e, t, n, r, i, a) {
	let o = {
		id: t,
		body: n,
		api_version: r,
		update_mask: i
	}, s = B("body", o.body, { explode: !0 }), c = U("/{api_version}/agents/templates/{templatesId}", {
		api_version: V("api_version", o.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		templatesId: V("templatesId", o.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!c.ok) return [c, { status: "invalid" }];
	let l = c.value, u = H({ update_mask: o.update_mask }), d = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), f = q(await J(e._options.security)), p = {
		options: e._options,
		base_url: a?.server_url ?? e._baseURL ?? "",
		operation_id: "UpdateAgentTemplate",
		o_auth2_scopes: null,
		resolved_security: f,
		security_source: e._options.security,
		retry_config: a?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: a?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, m = e._createRequest(p, {
		security: f,
		method: "PATCH",
		baseURL: a?.server_url,
		path: l,
		headers: d,
		query: u,
		body: s,
		userAgent: e._options.user_agent,
		timeout_ms: a?.timeout_ms || e._options.timeout_ms || -1
	}, a);
	if (!m.ok) return [m, { status: "invalid" }];
	let h = m.value, g = await e._do(h, {
		context: p,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: p.retry_config,
		retryCodes: p.retry_codes
	});
	if (!g.ok) return [g, {
		status: "request-error",
		request: h
	}];
	let _ = g.value, [v] = await K(G("4XX"), G("5XX"), W("default"))(_, h);
	return v.ok, [v, {
		status: "complete",
		request: h,
		response: _
	}];
}
var g1 = class extends a_ {
	list(e, t) {
		return X(f1(this, e?.api_version, e?.page_size, e?.page_token, t));
	}
	create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return X(o1(this, r, n, t));
	}
	delete(e, t, n) {
		return X(c1(this, e, t?.api_version, n));
	}
	get(e, t, n) {
		return X(u1(this, e, t?.api_version, n));
	}
	update(e, t, n) {
		let { api_version: r, update_mask: i } = t, a = C(t, ["api_version", "update_mask"]);
		return X(m1(this, e, a, r, i, n));
	}
}, _1 = class extends a_ {
	get templates() {
		return this._templates ??= new g1(this._options);
	}
	list(e, t) {
		return X(n1(this, e?.api_version, e?.page_size, e?.page_token, e?.template, t));
	}
	create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return X(C_(this, r, n, t));
	}
	delete(e, t, n) {
		return X(T_(this, e, t?.api_version, n));
	}
	get(e, t, n) {
		return X(e1(this, e, t?.api_version, n));
	}
	update(e, t, n) {
		let { api_version: r, update_mask: i } = t, a = C(t, ["api_version", "update_mask"]);
		return X(i1(this, e, a, r, i, n));
	}
};
function v1(e, t, n, r) {
	return new Y(y1(e, t, n, r));
}
async function y1(e, t, n, r) {
	let i = {
		body: t,
		api_version: n
	}, a = B("body", i.body, { explode: !0 }), o = U("/{api_version}/credentials", { api_version: V("api_version", i.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), l = q(await J(e._options.security)), u = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "CreateCredential",
		o_auth2_scopes: null,
		resolved_security: l,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, d = e._createRequest(u, {
		security: l,
		method: "POST",
		baseURL: r?.server_url,
		path: s,
		headers: c,
		body: a,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!d.ok) return [d, { status: "invalid" }];
	let f = d.value, p = await e._do(f, {
		context: u,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: u.retry_config,
		retryCodes: u.retry_codes
	});
	if (!p.ok) return [p, {
		status: "request-error",
		request: f
	}];
	let m = p.value, [h] = await K(G("4XX"), G("5XX"), W("default"))(m, f);
	return h.ok, [h, {
		status: "complete",
		request: f,
		response: m
	}];
}
function b1(e, t, n, r) {
	return new Y(x1(e, t, n, r));
}
async function x1(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/credentials/{id}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "DeleteCredential",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "DELETE",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function S1(e, t, n, r) {
	return new Y(C1(e, t, n, r));
}
async function C1(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/credentials/{id}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "GetCredential",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "GET",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function w1(e, t, n, r, i) {
	return new Y(T1(e, t, n, r, i));
}
async function T1(e, t, n, r, i) {
	let a = {
		api_version: t,
		page_size: n,
		page_token: r
	}, o = U("/{api_version}/credentials", { api_version: V("api_version", a?.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = H({
		page_size: a?.page_size,
		page_token: a?.page_token
	}), l = new Headers(z({ Accept: "application/json" })), u = q(await J(e._options.security)), d = {
		options: e._options,
		base_url: i?.server_url ?? e._baseURL ?? "",
		operation_id: "ListCredentials",
		o_auth2_scopes: null,
		resolved_security: u,
		security_source: e._options.security,
		retry_config: i?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: i?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, f = e._createRequest(d, {
		security: u,
		method: "GET",
		baseURL: i?.server_url,
		path: s,
		headers: l,
		query: c,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: i?.timeout_ms || e._options.timeout_ms || -1
	}, i);
	if (!f.ok) return [f, { status: "invalid" }];
	let p = f.value, m = await e._do(p, {
		context: d,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: d.retry_config,
		retryCodes: d.retry_codes
	});
	if (!m.ok) return [m, {
		status: "request-error",
		request: p
	}];
	let h = m.value, [g] = await K(G("4XX"), G("5XX"), W("default"))(h, p);
	return g.ok, [g, {
		status: "complete",
		request: p,
		response: h
	}];
}
function E1(e, t, n, r, i, a) {
	return new Y(e0(e, t, n, r, i, a));
}
async function e0(e, t, n, r, i, a) {
	let o = {
		id: t,
		body: n,
		api_version: r,
		update_mask: i
	}, s = B("body", o.body, { explode: !0 }), c = U("/{api_version}/credentials/{id}", {
		api_version: V("api_version", o.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", o.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!c.ok) return [c, { status: "invalid" }];
	let l = c.value, u = H({ update_mask: o.update_mask }), d = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), f = q(await J(e._options.security)), p = {
		options: e._options,
		base_url: a?.server_url ?? e._baseURL ?? "",
		operation_id: "UpdateCredential",
		o_auth2_scopes: null,
		resolved_security: f,
		security_source: e._options.security,
		retry_config: a?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: a?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, m = e._createRequest(p, {
		security: f,
		method: "PATCH",
		baseURL: a?.server_url,
		path: l,
		headers: d,
		query: u,
		body: s,
		userAgent: e._options.user_agent,
		timeout_ms: a?.timeout_ms || e._options.timeout_ms || -1
	}, a);
	if (!m.ok) return [m, { status: "invalid" }];
	let h = m.value, g = await e._do(h, {
		context: p,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: p.retry_config,
		retryCodes: p.retry_codes
	});
	if (!g.ok) return [g, {
		status: "request-error",
		request: h
	}];
	let _ = g.value, [v] = await K(G("4XX"), G("5XX"), W("default"))(_, h);
	return v.ok, [v, {
		status: "complete",
		request: h,
		response: _
	}];
}
var t0 = class extends a_ {
	list(e, t) {
		return X(w1(this, e?.api_version, e?.page_size, e?.page_token, t));
	}
	create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return X(v1(this, r, n, t));
	}
	delete(e, t, n) {
		return X(b1(this, e, t?.api_version, n));
	}
	get(e, t, n) {
		return X(S1(this, e, t?.api_version, n));
	}
	update(e, t, n) {
		let { api_version: r, update_mask: i } = t, a = C(t, ["api_version", "update_mask"]);
		return X(E1(this, e, a, r, i, n));
	}
};
function n0(e, t, n, r) {
	return new Y(r0(e, t, n, r));
}
async function r0(e, t, n, r) {
	let i = {
		body: t,
		api_version: n
	}, a = B("body", i.body, { explode: !0 }), o = U("/{api_version}/decisions", { api_version: V("api_version", i.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), l = q(await J(e._options.security)), u = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "CreateDecision",
		o_auth2_scopes: null,
		resolved_security: l,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, d = e._createRequest(u, {
		security: l,
		method: "POST",
		baseURL: r?.server_url,
		path: s,
		headers: c,
		body: a,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!d.ok) return [d, { status: "invalid" }];
	let f = d.value, p = await e._do(f, {
		context: u,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: u.retry_config,
		retryCodes: u.retry_codes
	});
	if (!p.ok) return [p, {
		status: "request-error",
		request: f
	}];
	let m = p.value, [h] = await K(G("4XX"), G("5XX"), W("default"))(m, f);
	return h.ok, [h, {
		status: "complete",
		request: f,
		response: m
	}];
}
var i0 = class extends a_ {
	create(e, t, n) {
		return X(n0(this, e, t, n));
	}
};
function a0(e, t, n, r) {
	return new Y(o0(e, t, n, r));
}
async function o0(e, t, n, r) {
	let i = {
		body: t,
		api_version: n
	}, a = B("body", i.body, { explode: !0 }), o = U("/{api_version}/environments", { api_version: V("api_version", i.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), l = q(await J(e._options.security)), u = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "CreateEnvironment",
		o_auth2_scopes: null,
		resolved_security: l,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, d = e._createRequest(u, {
		security: l,
		method: "POST",
		baseURL: r?.server_url,
		path: s,
		headers: c,
		body: a,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!d.ok) return [d, { status: "invalid" }];
	let f = d.value, p = await e._do(f, {
		context: u,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: u.retry_config,
		retryCodes: u.retry_codes
	});
	if (!p.ok) return [p, {
		status: "request-error",
		request: f
	}];
	let m = p.value, [h] = await K(G("4XX"), G("5XX"), W("default"))(m, f);
	return h.ok, [h, {
		status: "complete",
		request: f,
		response: m
	}];
}
function s0(e, t, n, r) {
	return new Y(c0(e, t, n, r));
}
async function c0(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/environments/{id}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "DeleteEnvironment",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "DELETE",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function l0(e, t, n, r) {
	return new Y(u0(e, t, n, r));
}
async function u0(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/environments/{id}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "GetEnvironment",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "GET",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function d0(e, t, n, r, i, a) {
	return new Y(f0(e, t, n, r, i, a));
}
async function f0(e, t, n, r, i, a) {
	let o = {
		api_version: t,
		mode: n,
		page_size: r,
		page_token: i
	}, s = U("/{api_version}/environments", { api_version: V("api_version", o?.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!s.ok) return [s, { status: "invalid" }];
	let c = s.value, l = H({
		mode: o?.mode,
		page_size: o?.page_size,
		page_token: o?.page_token
	}), u = new Headers(z({ Accept: "application/json" })), d = q(await J(e._options.security)), f = {
		options: e._options,
		base_url: a?.server_url ?? e._baseURL ?? "",
		operation_id: "ListEnvironments",
		o_auth2_scopes: null,
		resolved_security: d,
		security_source: e._options.security,
		retry_config: a?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: a?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, p = e._createRequest(f, {
		security: d,
		method: "GET",
		baseURL: a?.server_url,
		path: c,
		headers: u,
		query: l,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: a?.timeout_ms || e._options.timeout_ms || -1
	}, a);
	if (!p.ok) return [p, { status: "invalid" }];
	let m = p.value, h = await e._do(m, {
		context: f,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: f.retry_config,
		retryCodes: f.retry_codes
	});
	if (!h.ok) return [h, {
		status: "request-error",
		request: m
	}];
	let g = h.value, [_] = await K(G("4XX"), G("5XX"), W("default"))(g, m);
	return _.ok, [_, {
		status: "complete",
		request: m,
		response: g
	}];
}
function p0(e, t, n, r, i, a, o, s) {
	return new Y(m0(e, t, n, r, i, a, o, s));
}
async function m0(e, t, n, r, i, a, o, s) {
	let c = {
		environment: t,
		path: n,
		api_version: r,
		page_size: i,
		page_token: a,
		recursive: o
	}, l = U("/{api_version}/environments/{environment}/files/{path}", {
		api_version: V("api_version", c.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		environment: V("environment", c.environment, {
			explode: !1,
			charEncoding: "percent"
		}),
		path: V("path", c.path, {
			explode: !1,
			charEncoding: "percentExceptReserved"
		})
	});
	if (!l.ok) return [l, { status: "invalid" }];
	let u = l.value, d = H({
		page_size: c.page_size,
		page_token: c.page_token,
		recursive: c.recursive
	}), f = new Headers(z({ Accept: "application/json" })), p = q(await J(e._options.security)), m = {
		options: e._options,
		base_url: s?.server_url ?? e._baseURL ?? "",
		operation_id: "GetEnvironmentFiles",
		o_auth2_scopes: null,
		resolved_security: p,
		security_source: e._options.security,
		retry_config: s?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: s?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, h = e._createRequest(m, {
		security: p,
		method: "GET",
		baseURL: s?.server_url,
		path: u,
		headers: f,
		query: d,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: s?.timeout_ms || e._options.timeout_ms || -1
	}, s);
	if (!h.ok) return [h, { status: "invalid" }];
	let g = h.value, _ = await e._do(g, {
		context: m,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: m.retry_config,
		retryCodes: m.retry_codes
	});
	if (!_.ok) return [_, {
		status: "request-error",
		request: g
	}];
	let v = _.value, [y] = await K(W(200), G("4XX"), G("5XX"))(v, g);
	return y.ok, [y, {
		status: "complete",
		request: g,
		response: v
	}];
}
var h0 = class extends a_ {
	list(e, t, n, r) {
		return X(p0(this, e, t, n?.api_version, n?.page_size, n?.page_token, n?.recursive, r));
	}
};
function g0(e, t, n, r, i, a, o, s, c, l, u) {
	return new Y(_0(e, t, n, r, i, a, o, s, c, l, u));
}
async function _0(e, t, n, r, i, a, o, s, c, l, u) {
	let d = {
		environment: t,
		path: n,
		"X-Goog-Upload-Command": r,
		"X-Goog-Upload-Header-Content-Length": i,
		"X-Goog-Upload-Header-Content-Type": a,
		"X-Goog-Upload-Protocol": o,
		api_version: s,
		extract: c,
		overwrite: l
	}, f = U("/upload/{api_version}/environments/{environment}/files/{path}", {
		api_version: V("api_version", d.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		environment: V("environment", d.environment, {
			explode: !1,
			charEncoding: "percent"
		}),
		path: V("path", d.path, {
			explode: !1,
			charEncoding: "percentExceptReserved"
		})
	});
	if (!f.ok) return [f, { status: "invalid" }];
	let p = f.value, m = H({
		extract: d.extract,
		overwrite: d.overwrite
	}), h = new Headers(z({
		Accept: "*/*",
		"X-Goog-Upload-Command": V("X-Goog-Upload-Command", d["X-Goog-Upload-Command"], {
			explode: !1,
			charEncoding: "none"
		}),
		"X-Goog-Upload-Header-Content-Length": V("X-Goog-Upload-Header-Content-Length", d["X-Goog-Upload-Header-Content-Length"], {
			explode: !1,
			charEncoding: "none"
		}),
		"X-Goog-Upload-Header-Content-Type": V("X-Goog-Upload-Header-Content-Type", d["X-Goog-Upload-Header-Content-Type"], {
			explode: !1,
			charEncoding: "none"
		}),
		"X-Goog-Upload-Protocol": V("X-Goog-Upload-Protocol", d["X-Goog-Upload-Protocol"], {
			explode: !1,
			charEncoding: "none"
		})
	})), g = q(await J(e._options.security)), _ = {
		options: e._options,
		base_url: u?.server_url ?? e._baseURL ?? "",
		operation_id: "StartEnvironmentFileUpload",
		o_auth2_scopes: null,
		resolved_security: g,
		security_source: e._options.security,
		retry_config: u?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: u?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, v = e._createRequest(_, {
		security: g,
		method: "PUT",
		baseURL: u?.server_url,
		path: p,
		headers: h,
		query: m,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: u?.timeout_ms || e._options.timeout_ms || -1
	}, u);
	if (!v.ok) return [v, { status: "invalid" }];
	let y = v.value, b = await e._do(y, {
		context: _,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: _.retry_config,
		retryCodes: _.retry_codes
	});
	if (!b.ok) return [b, {
		status: "request-error",
		request: y
	}];
	let x = b.value, S = { httpMeta: {
		response: x,
		request: y
	} }, [C] = await K(m_(200, { hdrs: !0 }), G("4XX"), G("5XX"))(x, y, { extraFields: S });
	return C.ok, [C, {
		status: "complete",
		request: y,
		response: x
	}];
}
var v0 = class extends a_ {
	startUpload(e, t, n, r) {
		return X(g0(this, e, t, n["X-Goog-Upload-Command"], n["X-Goog-Upload-Header-Content-Length"], n["X-Goog-Upload-Header-Content-Type"], n["X-Goog-Upload-Protocol"], n.api_version, n.extract, n.overwrite, r));
	}
}, y0 = class extends a_ {
	get internal() {
		return this._internal ??= new v0(this._options);
	}
	get files() {
		return this._files ??= new h0(this._options);
	}
	listEnvironments(e, t) {
		return X(d0(this, e?.api_version, e?.mode, e?.page_size, e?.page_token, t));
	}
	createEnvironment(e, t, n) {
		return X(a0(this, e, t, n));
	}
	deleteEnvironment(e, t, n) {
		return X(s0(this, e, t?.api_version, n));
	}
	getEnvironment(e, t, n) {
		return X(l0(this, e, t?.api_version, n));
	}
}, b0 = class extends gm {
	constructor(e, t) {
		let n = e.error?.message || `API error occurred: ${JSON.stringify(e)}`;
		super(n, t), this.data$ = e, this.error = e.error, this.name = "CancelInteractionByIdServerError";
	}
}, x0 = class extends gm {
	constructor(e, t) {
		let n = e.error?.message || `API error occurred: ${JSON.stringify(e)}`;
		super(n, t), this.data$ = e, this.error = e.error, this.name = "CancelInteractionByIdClientError";
	}
}, S0 = class extends gm {
	constructor(e, t) {
		let n = e.error?.message || `API error occurred: ${JSON.stringify(e)}`;
		super(n, t), this.data$ = e, this.error = e.error, this.name = "CreateInteractionServerError";
	}
}, C0 = class extends gm {
	constructor(e, t) {
		let n = e.error?.message || `API error occurred: ${JSON.stringify(e)}`;
		super(n, t), this.data$ = e, this.error = e.error, this.name = "CreateInteractionClientError";
	}
}, w0 = class extends gm {
	constructor(e, t) {
		let n = e.error?.message || `API error occurred: ${JSON.stringify(e)}`;
		super(n, t), this.data$ = e, this.error = e.error, this.name = "DeleteInteractionServerError";
	}
}, T0 = class extends gm {
	constructor(e, t) {
		let n = e.error?.message || `API error occurred: ${JSON.stringify(e)}`;
		super(n, t), this.data$ = e, this.error = e.error, this.name = "DeleteInteractionClientError";
	}
}, E0 = class extends gm {
	constructor(e, t) {
		let n = e.error?.message || `API error occurred: ${JSON.stringify(e)}`;
		super(n, t), this.data$ = e, this.error = e.error, this.name = "GetInteractionByIdServerError";
	}
}, ev = class extends gm {
	constructor(e, t) {
		let n = e.error?.message || `API error occurred: ${JSON.stringify(e)}`;
		super(n, t), this.data$ = e, this.error = e.error, this.name = "GetInteractionByIdClientError";
	}
};
function tv(e, t, n, r) {
	return new Y(nv(e, t, n, r));
}
async function nv(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/interactions/{interactionsId}/cancel", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		interactionsId: V("interactionsId", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "cancelInteractionById",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "POST",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, m = { httpMeta: {
		response: p,
		request: d
	} }, [h] = await K(W(200), f_("4XX", x0), f_("5XX", b0))(p, d, { extraFields: m });
	return h.ok, [h, {
		status: "complete",
		request: d,
		response: p
	}];
}
function rv(e, t, n, r) {
	return new Y(iv(e, t, n, r));
}
async function iv(e, t, n, r) {
	let i = {
		body: t,
		api_version: n
	}, a = i, o = B("body", a.body, { explode: !0 }), s = U("/{api_version}/interactions", { api_version: V("api_version", a.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!s.ok) return [s, { status: "invalid" }];
	let c = s.value, l = new Headers(z({
		"Content-Type": "application/json",
		Accept: i?.body?.stream ? "text/event-stream" : "application/json"
	})), u = q(await J(e._options.security)), d = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "CreateInteraction",
		o_auth2_scopes: null,
		resolved_security: u,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, f = e._createRequest(d, {
		security: u,
		method: "POST",
		baseURL: r?.server_url,
		path: c,
		headers: l,
		body: o,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!f.ok) return [f, { status: "invalid" }];
	let p = f.value, m = await e._do(p, {
		context: d,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: d.retry_config,
		retryCodes: d.retry_codes
	});
	if (!m.ok) return [m, {
		status: "request-error",
		request: p
	}];
	let h = m.value, g = { httpMeta: {
		response: h,
		request: p
	} }, [_] = await K(W(200), p_(200, {
		sentinel: "[DONE]",
		flattened: !0
	}), f_("4XX", C0), f_("5XX", S0))(h, p, { extraFields: g });
	return _.ok, [_, {
		status: "complete",
		request: p,
		response: h
	}];
}
function av(e, t, n, r) {
	return new Y(ov(e, t, n, r));
}
async function ov(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/interactions/{interactionsId}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		interactionsId: V("interactionsId", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "deleteInteraction",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "DELETE",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, m = { httpMeta: {
		response: p,
		request: d
	} }, [h] = await K(m_(200), f_("4XX", T0), f_("5XX", w0))(p, d, { extraFields: m });
	return h.ok, [h, {
		status: "complete",
		request: d,
		response: p
	}];
}
function sv(e, t, n, r, i, a, o) {
	return new Y(cv(e, t, n, r, i, a, o));
}
async function cv(e, t, n, r, i, a, o) {
	let s = {
		id: t,
		api_version: n,
		include_input: r,
		last_event_id: i,
		stream: a
	}, c = s, l = U("/{api_version}/interactions/{interactionsId}", {
		api_version: V("api_version", c.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		interactionsId: V("interactionsId", c.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!l.ok) return [l, { status: "invalid" }];
	let u = l.value, d = H({
		include_input: c.include_input,
		last_event_id: c.last_event_id,
		stream: c.stream
	}), f = new Headers(z({ Accept: s?.stream ? "text/event-stream" : "application/json" })), p = q(await J(e._options.security)), m = {
		options: e._options,
		base_url: o?.server_url ?? e._baseURL ?? "",
		operation_id: "getInteractionById",
		o_auth2_scopes: null,
		resolved_security: p,
		security_source: e._options.security,
		retry_config: o?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: o?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, h = e._createRequest(m, {
		security: p,
		method: "GET",
		baseURL: o?.server_url,
		path: u,
		headers: f,
		query: d,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: o?.timeout_ms || e._options.timeout_ms || -1
	}, o);
	if (!h.ok) return [h, { status: "invalid" }];
	let g = h.value, _ = await e._do(g, {
		context: m,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: m.retry_config,
		retryCodes: m.retry_codes
	});
	if (!_.ok) return [_, {
		status: "request-error",
		request: g
	}];
	let v = _.value, y = { httpMeta: {
		response: v,
		request: g
	} }, [b] = await K(W(200), p_(200, {
		sentinel: "[DONE]",
		flattened: !0
	}), f_("4XX", ev), f_("5XX", E0))(v, g, { extraFields: y });
	return b.ok, [b, {
		status: "complete",
		request: g,
		response: v
	}];
}
function lv(e, t, n, r, i) {
	return new Y(uv(e, t, n, r, i));
}
async function uv(e, t, n, r, i) {
	let a = {
		interaction_id: t,
		body: n,
		api_version: r
	}, o = B("body", a.body, { explode: !0 }), s = U("/{api_version}/interactions/{interactionsId}/auth_tokens", {
		api_version: V("api_version", a.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		interactionsId: V("interactionsId", a.interaction_id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!s.ok) return [s, { status: "invalid" }];
	let c = s.value, l = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), u = q(await J(e._options.security)), d = {
		options: e._options,
		base_url: i?.server_url ?? e._baseURL ?? "",
		operation_id: "CreateInteractionAuthToken",
		o_auth2_scopes: null,
		resolved_security: u,
		security_source: e._options.security,
		retry_config: i?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: i?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, f = e._createRequest(d, {
		security: u,
		method: "POST",
		baseURL: i?.server_url,
		path: c,
		headers: l,
		body: o,
		userAgent: e._options.user_agent,
		timeout_ms: i?.timeout_ms || e._options.timeout_ms || -1
	}, i);
	if (!f.ok) return [f, { status: "invalid" }];
	let p = f.value, m = await e._do(p, {
		context: d,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: d.retry_config,
		retryCodes: d.retry_codes
	});
	if (!m.ok) return [m, {
		status: "request-error",
		request: p
	}];
	let h = m.value, [g] = await K(G("4XX"), G("5XX"), W("default"))(h, p);
	return g.ok, [g, {
		status: "complete",
		request: p,
		response: h
	}];
}
function dv(e, t, n, r, i) {
	return new Y(fv(e, t, n, r, i));
}
async function fv(e, t, n, r, i) {
	let a = {
		interaction_id: t,
		auth_token: n,
		api_version: r
	}, o = U("/{api_version}/interactions/{interactionsId}/auth_tokens/{auth_tokensId}", {
		api_version: V("api_version", a.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		auth_tokensId: V("auth_tokensId", a.auth_token, {
			explode: !1,
			charEncoding: "percent"
		}),
		interactionsId: V("interactionsId", a.interaction_id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = new Headers(z({ Accept: "application/json" })), l = q(await J(e._options.security)), u = {
		options: e._options,
		base_url: i?.server_url ?? e._baseURL ?? "",
		operation_id: "DeleteInteractionAuthToken",
		o_auth2_scopes: null,
		resolved_security: l,
		security_source: e._options.security,
		retry_config: i?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: i?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, d = e._createRequest(u, {
		security: l,
		method: "DELETE",
		baseURL: i?.server_url,
		path: s,
		headers: c,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: i?.timeout_ms || e._options.timeout_ms || -1
	}, i);
	if (!d.ok) return [d, { status: "invalid" }];
	let f = d.value, p = await e._do(f, {
		context: u,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: u.retry_config,
		retryCodes: u.retry_codes
	});
	if (!p.ok) return [p, {
		status: "request-error",
		request: f
	}];
	let m = p.value, [h] = await K(G("4XX"), G("5XX"), W("default"))(m, f);
	return h.ok, [h, {
		status: "complete",
		request: f,
		response: m
	}];
}
var pv = class extends a_ {
	create(e, t, n) {
		let { api_version: r } = t, i = C(t, ["api_version"]);
		return X(lv(this, e, i, r, n));
	}
	delete(e, t, n, r) {
		return X(dv(this, e, t, n?.api_version, r));
	}
}, mv = class extends a_ {
	get auth_tokens() {
		return this._auth_tokens ??= new pv(this._options);
	}
	create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return X(rv(this, r, n, t));
	}
	delete(e, t, n) {
		return X(av(this, e, t?.api_version, n));
	}
	get(e, t, n) {
		return X(sv(this, e, t?.api_version, t?.include_input, t?.last_event_id, t?.stream, n));
	}
	cancel(e, t, n) {
		return X(tv(this, e, t?.api_version, n));
	}
};
function hv(e, t, n, r) {
	return new Y(gv(e, t, n, r));
}
async function gv(e, t, n, r) {
	let i = {
		body: t,
		api_version: n
	}, a = B("body", i.body, { explode: !0 }), o = U("/{api_version}/triggers", { api_version: V("api_version", i.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), l = q(await J(e._options.security)), u = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "CreateTrigger",
		o_auth2_scopes: null,
		resolved_security: l,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, d = e._createRequest(u, {
		security: l,
		method: "POST",
		baseURL: r?.server_url,
		path: s,
		headers: c,
		body: a,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!d.ok) return [d, { status: "invalid" }];
	let f = d.value, p = await e._do(f, {
		context: u,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: u.retry_config,
		retryCodes: u.retry_codes
	});
	if (!p.ok) return [p, {
		status: "request-error",
		request: f
	}];
	let m = p.value, [h] = await K(G("4XX"), G("5XX"), W("default"))(m, f);
	return h.ok, [h, {
		status: "complete",
		request: f,
		response: m
	}];
}
function _v(e, t, n, r) {
	return new Y(vv(e, t, n, r));
}
async function vv(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/triggers/{id}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "DeleteTrigger",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "DELETE",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function yv(e, t, n, r) {
	return new Y(bv(e, t, n, r));
}
async function bv(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/triggers/{id}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "GetTrigger",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "GET",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function xv(e, t, n, r, i, a) {
	return new Y(Sv(e, t, n, r, i, a));
}
async function Sv(e, t, n, r, i, a) {
	let o = {
		trigger_id: t,
		api_version: n,
		page_size: r,
		page_token: i
	}, s = U("/{api_version}/triggers/{triggerId}/executions", {
		api_version: V("api_version", o.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		triggerId: V("triggerId", o.trigger_id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!s.ok) return [s, { status: "invalid" }];
	let c = s.value, l = H({
		page_size: o.page_size,
		page_token: o.page_token
	}), u = new Headers(z({ Accept: "application/json" })), d = q(await J(e._options.security)), f = {
		options: e._options,
		base_url: a?.server_url ?? e._baseURL ?? "",
		operation_id: "ListTriggerExecutions",
		o_auth2_scopes: null,
		resolved_security: d,
		security_source: e._options.security,
		retry_config: a?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: a?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, p = e._createRequest(f, {
		security: d,
		method: "GET",
		baseURL: a?.server_url,
		path: c,
		headers: u,
		query: l,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: a?.timeout_ms || e._options.timeout_ms || -1
	}, a);
	if (!p.ok) return [p, { status: "invalid" }];
	let m = p.value, h = await e._do(m, {
		context: f,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: f.retry_config,
		retryCodes: f.retry_codes
	});
	if (!h.ok) return [h, {
		status: "request-error",
		request: m
	}];
	let g = h.value, [_] = await K(G("4XX"), G("5XX"), W("default"))(g, m);
	return _.ok, [_, {
		status: "complete",
		request: m,
		response: g
	}];
}
function Cv(e, t, n, r, i, a) {
	return new Y(wv(e, t, n, r, i, a));
}
async function wv(e, t, n, r, i, a) {
	let o = {
		api_version: t,
		filter: n,
		page_size: r,
		page_token: i
	}, s = U("/{api_version}/triggers", { api_version: V("api_version", o?.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!s.ok) return [s, { status: "invalid" }];
	let c = s.value, l = H({
		filter: o?.filter,
		page_size: o?.page_size,
		page_token: o?.page_token
	}), u = new Headers(z({ Accept: "application/json" })), d = q(await J(e._options.security)), f = {
		options: e._options,
		base_url: a?.server_url ?? e._baseURL ?? "",
		operation_id: "ListTriggers",
		o_auth2_scopes: null,
		resolved_security: d,
		security_source: e._options.security,
		retry_config: a?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: a?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, p = e._createRequest(f, {
		security: d,
		method: "GET",
		baseURL: a?.server_url,
		path: c,
		headers: u,
		query: l,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: a?.timeout_ms || e._options.timeout_ms || -1
	}, a);
	if (!p.ok) return [p, { status: "invalid" }];
	let m = p.value, h = await e._do(m, {
		context: f,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: f.retry_config,
		retryCodes: f.retry_codes
	});
	if (!h.ok) return [h, {
		status: "request-error",
		request: m
	}];
	let g = h.value, [_] = await K(G("4XX"), G("5XX"), W("default"))(g, m);
	return _.ok, [_, {
		status: "complete",
		request: m,
		response: g
	}];
}
function Tv(e, t, n, r) {
	return new Y(Ev(e, t, n, r));
}
async function Ev(e, t, n, r) {
	let i = {
		trigger_id: t,
		api_version: n
	}, a = U("/{api_version}/triggers/{triggerId}/executions", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		triggerId: V("triggerId", i.trigger_id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "RunTrigger",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "POST",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function ey(e, t, n, r, i) {
	return new Y(ty(e, t, n, r, i));
}
async function ty(e, t, n, r, i) {
	let a = {
		id: t,
		body: n,
		api_version: r
	}, o = B("body", a.body, { explode: !0 }), s = U("/{api_version}/triggers/{id}", {
		api_version: V("api_version", a.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", a.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!s.ok) return [s, { status: "invalid" }];
	let c = s.value, l = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), u = q(await J(e._options.security)), d = {
		options: e._options,
		base_url: i?.server_url ?? e._baseURL ?? "",
		operation_id: "UpdateTrigger",
		o_auth2_scopes: null,
		resolved_security: u,
		security_source: e._options.security,
		retry_config: i?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: i?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, f = e._createRequest(d, {
		security: u,
		method: "PATCH",
		baseURL: i?.server_url,
		path: c,
		headers: l,
		body: o,
		userAgent: e._options.user_agent,
		timeout_ms: i?.timeout_ms || e._options.timeout_ms || -1
	}, i);
	if (!f.ok) return [f, { status: "invalid" }];
	let p = f.value, m = await e._do(p, {
		context: d,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: d.retry_config,
		retryCodes: d.retry_codes
	});
	if (!m.ok) return [m, {
		status: "request-error",
		request: p
	}];
	let h = m.value, [g] = await K(G("4XX"), G("5XX"), W("default"))(h, p);
	return g.ok, [g, {
		status: "complete",
		request: p,
		response: h
	}];
}
var ny = class extends a_ {
	list(e, t) {
		return X(Cv(this, e?.api_version, e?.filter, e?.page_size, e?.page_token, t));
	}
	create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return X(hv(this, r, n, t));
	}
	delete(e, t, n) {
		return X(_v(this, e, t?.api_version, n));
	}
	get(e, t, n) {
		return X(yv(this, e, t?.api_version, n));
	}
	update(e, t, n) {
		let { api_version: r } = t, i = C(t, ["api_version"]);
		return X(ey(this, e, i, r, n));
	}
	listExecutions(e, t, n) {
		return X(xv(this, e, t?.api_version, t?.page_size, t?.page_token, n));
	}
	run(e, t, n) {
		return X(Tv(this, e, t?.api_version, n));
	}
};
function ry(e, t, n, r) {
	return new Y(iy(e, t, n, r));
}
async function iy(e, t, n, r) {
	let i = {
		body: t,
		api_version: n
	}, a = B("body", i.body, { explode: !0 }), o = U("/{api_version}/voices", { api_version: V("api_version", i.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), l = q(await J(e._options.security)), u = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "CreateVoice",
		o_auth2_scopes: null,
		resolved_security: l,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, d = e._createRequest(u, {
		security: l,
		method: "POST",
		baseURL: r?.server_url,
		path: s,
		headers: c,
		body: a,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!d.ok) return [d, { status: "invalid" }];
	let f = d.value, p = await e._do(f, {
		context: u,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: u.retry_config,
		retryCodes: u.retry_codes
	});
	if (!p.ok) return [p, {
		status: "request-error",
		request: f
	}];
	let m = p.value, [h] = await K(G("4XX"), G("5XX"), W("default"))(m, f);
	return h.ok, [h, {
		status: "complete",
		request: f,
		response: m
	}];
}
function ay(e, t, n, r) {
	return new Y(oy(e, t, n, r));
}
async function oy(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/voices/{voicesId}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		voicesId: V("voicesId", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "DeleteVoice",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "DELETE",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function sy(e, t, n, r) {
	return new Y(cy(e, t, n, r));
}
async function cy(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/voices/{voicesId}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		voicesId: V("voicesId", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "GetVoice",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "GET",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function ly(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
	return new Y(uy(e, t, n, r, i, a, o, s, c, l, u, d, f, p));
}
async function uy(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
	let m = {
		api_version: t,
		accent: n,
		contexts: r,
		gender: i,
		language_code: a,
		page_size: o,
		page_token: s,
		persona: c,
		pitch: l,
		region_code: u,
		search: d,
		type: f
	}, h = U("/{api_version}/voices", { api_version: V("api_version", m?.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!h.ok) return [h, { status: "invalid" }];
	let g = h.value, _ = H({
		accent: m?.accent,
		context: m?.contexts,
		gender: m?.gender,
		language_code: m?.language_code,
		page_size: m?.page_size,
		page_token: m?.page_token,
		persona: m?.persona,
		pitch: m?.pitch,
		region_code: m?.region_code,
		search: m?.search,
		type: m?.type
	}), v = new Headers(z({ Accept: "application/json" })), y = q(await J(e._options.security)), b = {
		options: e._options,
		base_url: p?.server_url ?? e._baseURL ?? "",
		operation_id: "ListVoices",
		o_auth2_scopes: null,
		resolved_security: y,
		security_source: e._options.security,
		retry_config: p?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: p?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, x = e._createRequest(b, {
		security: y,
		method: "GET",
		baseURL: p?.server_url,
		path: g,
		headers: v,
		query: _,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: p?.timeout_ms || e._options.timeout_ms || -1
	}, p);
	if (!x.ok) return [x, { status: "invalid" }];
	let S = x.value, C = await e._do(S, {
		context: b,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: b.retry_config,
		retryCodes: b.retry_codes
	});
	if (!C.ok) return [C, {
		status: "request-error",
		request: S
	}];
	let w = C.value, [T] = await K(G("4XX"), G("5XX"), W("default"))(w, S);
	return T.ok, [T, {
		status: "complete",
		request: S,
		response: w
	}];
}
var dy = class extends a_ {
	list(e, t) {
		return X(ly(this, e?.api_version, e?.accent, e?.contexts, e?.gender, e?.language_code, e?.page_size, e?.page_token, e?.persona, e?.pitch, e?.region_code, e?.search, e?.type, t));
	}
	create(e, t, n) {
		return X(ry(this, e, t, n));
	}
	delete(e, t, n) {
		return X(ay(this, e, t?.api_version, n));
	}
	get(e, t, n) {
		return X(sy(this, e, t?.api_version, n));
	}
};
function fy(e, t, n, r) {
	return new Y(py(e, t, n, r));
}
async function py(e, t, n, r) {
	let i = {
		body: t,
		api_version: n
	}, a = B("body", i.body, { explode: !0 }), o = U("/{api_version}/webhooks", { api_version: V("api_version", i.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), l = q(await J(e._options.security)), u = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "CreateWebhook",
		o_auth2_scopes: null,
		resolved_security: l,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, d = e._createRequest(u, {
		security: l,
		method: "POST",
		baseURL: r?.server_url,
		path: s,
		headers: c,
		body: a,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!d.ok) return [d, { status: "invalid" }];
	let f = d.value, p = await e._do(f, {
		context: u,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: u.retry_config,
		retryCodes: u.retry_codes
	});
	if (!p.ok) return [p, {
		status: "request-error",
		request: f
	}];
	let m = p.value, [h] = await K(G("4XX"), G("5XX"), W("default"))(m, f);
	return h.ok, [h, {
		status: "complete",
		request: f,
		response: m
	}];
}
function my(e, t, n, r) {
	return new Y(hy(e, t, n, r));
}
async function hy(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/webhooks/{id}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "DeleteWebhook",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "DELETE",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function gy(e, t, n, r) {
	return new Y(_y(e, t, n, r));
}
async function _y(e, t, n, r) {
	let i = {
		id: t,
		api_version: n
	}, a = U("/{api_version}/webhooks/{id}", {
		api_version: V("api_version", i.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", i.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!a.ok) return [a, { status: "invalid" }];
	let o = a.value, s = new Headers(z({ Accept: "application/json" })), c = q(await J(e._options.security)), l = {
		options: e._options,
		base_url: r?.server_url ?? e._baseURL ?? "",
		operation_id: "GetWebhook",
		o_auth2_scopes: null,
		resolved_security: c,
		security_source: e._options.security,
		retry_config: r?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: r?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, u = e._createRequest(l, {
		security: c,
		method: "GET",
		baseURL: r?.server_url,
		path: o,
		headers: s,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: r?.timeout_ms || e._options.timeout_ms || -1
	}, r);
	if (!u.ok) return [u, { status: "invalid" }];
	let d = u.value, f = await e._do(d, {
		context: l,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: l.retry_config,
		retryCodes: l.retry_codes
	});
	if (!f.ok) return [f, {
		status: "request-error",
		request: d
	}];
	let p = f.value, [m] = await K(G("4XX"), G("5XX"), W("default"))(p, d);
	return m.ok, [m, {
		status: "complete",
		request: d,
		response: p
	}];
}
function vy(e, t, n, r, i) {
	return new Y(yy(e, t, n, r, i));
}
async function yy(e, t, n, r, i) {
	let a = {
		api_version: t,
		page_size: n,
		page_token: r
	}, o = U("/{api_version}/webhooks", { api_version: V("api_version", a?.api_version ?? e._options.api_version, {
		explode: !1,
		charEncoding: "percent"
	}) });
	if (!o.ok) return [o, { status: "invalid" }];
	let s = o.value, c = H({
		page_size: a?.page_size,
		page_token: a?.page_token
	}), l = new Headers(z({ Accept: "application/json" })), u = q(await J(e._options.security)), d = {
		options: e._options,
		base_url: i?.server_url ?? e._baseURL ?? "",
		operation_id: "ListWebhooks",
		o_auth2_scopes: null,
		resolved_security: u,
		security_source: e._options.security,
		retry_config: i?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: i?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, f = e._createRequest(d, {
		security: u,
		method: "GET",
		baseURL: i?.server_url,
		path: s,
		headers: l,
		query: c,
		body: null,
		userAgent: e._options.user_agent,
		timeout_ms: i?.timeout_ms || e._options.timeout_ms || -1
	}, i);
	if (!f.ok) return [f, { status: "invalid" }];
	let p = f.value, m = await e._do(p, {
		context: d,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: d.retry_config,
		retryCodes: d.retry_codes
	});
	if (!m.ok) return [m, {
		status: "request-error",
		request: p
	}];
	let h = m.value, [g] = await K(G("4XX"), G("5XX"), W("default"))(h, p);
	return g.ok, [g, {
		status: "complete",
		request: p,
		response: h
	}];
}
function by(e, t, n, r, i) {
	return new Y(xy(e, t, n, r, i));
}
async function xy(e, t, n, r, i) {
	let a = {
		id: t,
		api_version: n,
		body: r
	}, o = B("body", a.body, { explode: !0 }), s = U("/{api_version}/webhooks/{id}:ping", {
		api_version: V("api_version", a.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", a.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!s.ok) return [s, { status: "invalid" }];
	let c = s.value, l = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), u = q(await J(e._options.security)), d = {
		options: e._options,
		base_url: i?.server_url ?? e._baseURL ?? "",
		operation_id: "PingWebhook",
		o_auth2_scopes: null,
		resolved_security: u,
		security_source: e._options.security,
		retry_config: i?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: i?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, f = e._createRequest(d, {
		security: u,
		method: "POST",
		baseURL: i?.server_url,
		path: c,
		headers: l,
		body: o,
		userAgent: e._options.user_agent,
		timeout_ms: i?.timeout_ms || e._options.timeout_ms || -1
	}, i);
	if (!f.ok) return [f, { status: "invalid" }];
	let p = f.value, m = await e._do(p, {
		context: d,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: d.retry_config,
		retryCodes: d.retry_codes
	});
	if (!m.ok) return [m, {
		status: "request-error",
		request: p
	}];
	let h = m.value, [g] = await K(G("4XX"), G("5XX"), W("default"))(h, p);
	return g.ok, [g, {
		status: "complete",
		request: p,
		response: h
	}];
}
function Sy(e, t, n, r, i) {
	return new Y(Cy(e, t, n, r, i));
}
async function Cy(e, t, n, r, i) {
	let a = {
		id: t,
		body: n,
		api_version: r
	}, o = B("body", a.body, { explode: !0 }), s = U("/{api_version}/webhooks/{id}:rotateSigningSecret", {
		api_version: V("api_version", a.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", a.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!s.ok) return [s, { status: "invalid" }];
	let c = s.value, l = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), u = q(await J(e._options.security)), d = {
		options: e._options,
		base_url: i?.server_url ?? e._baseURL ?? "",
		operation_id: "RotateSigningSecret",
		o_auth2_scopes: null,
		resolved_security: u,
		security_source: e._options.security,
		retry_config: i?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: i?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, f = e._createRequest(d, {
		security: u,
		method: "POST",
		baseURL: i?.server_url,
		path: c,
		headers: l,
		body: o,
		userAgent: e._options.user_agent,
		timeout_ms: i?.timeout_ms || e._options.timeout_ms || -1
	}, i);
	if (!f.ok) return [f, { status: "invalid" }];
	let p = f.value, m = await e._do(p, {
		context: d,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: d.retry_config,
		retryCodes: d.retry_codes
	});
	if (!m.ok) return [m, {
		status: "request-error",
		request: p
	}];
	let h = m.value, [g] = await K(G("4XX"), G("5XX"), W("default"))(h, p);
	return g.ok, [g, {
		status: "complete",
		request: p,
		response: h
	}];
}
function wy(e, t, n, r, i, a) {
	return new Y(Ty(e, t, n, r, i, a));
}
async function Ty(e, t, n, r, i, a) {
	let o = {
		id: t,
		body: n,
		api_version: r,
		update_mask: i
	}, s = B("body", o.body, { explode: !0 }), c = U("/{api_version}/webhooks/{id}", {
		api_version: V("api_version", o.api_version ?? e._options.api_version, {
			explode: !1,
			charEncoding: "percent"
		}),
		id: V("id", o.id, {
			explode: !1,
			charEncoding: "percent"
		})
	});
	if (!c.ok) return [c, { status: "invalid" }];
	let l = c.value, u = H({ update_mask: o.update_mask }), d = new Headers(z({
		"Content-Type": "application/json",
		Accept: "application/json"
	})), f = q(await J(e._options.security)), p = {
		options: e._options,
		base_url: a?.server_url ?? e._baseURL ?? "",
		operation_id: "UpdateWebhook",
		o_auth2_scopes: null,
		resolved_security: f,
		security_source: e._options.security,
		retry_config: a?.retries || e._options.retry_config || {
			strategy: "attempt-count-backoff",
			backoff: {
				initialInterval: 500,
				maxInterval: 8e3,
				exponent: 2,
				maxElapsedTime: 3e4
			},
			retryConnectionErrors: !0,
			maxRetries: 4
		},
		retry_codes: a?.retry_codes || [
			"408",
			"409",
			"429",
			"5XX"
		]
	}, m = e._createRequest(p, {
		security: f,
		method: "PATCH",
		baseURL: a?.server_url,
		path: l,
		headers: d,
		query: u,
		body: s,
		userAgent: e._options.user_agent,
		timeout_ms: a?.timeout_ms || e._options.timeout_ms || -1
	}, a);
	if (!m.ok) return [m, { status: "invalid" }];
	let h = m.value, g = await e._do(h, {
		context: p,
		isErrorStatusCode: (e) => R({ status: e }, ["4XX", "5XX"]),
		retryConfig: p.retry_config,
		retryCodes: p.retry_codes
	});
	if (!g.ok) return [g, {
		status: "request-error",
		request: h
	}];
	let _ = g.value, [v] = await K(G("4XX"), G("5XX"), W("default"))(_, h);
	return v.ok, [v, {
		status: "complete",
		request: h,
		response: _
	}];
}
var Ey = class extends a_ {
	list(e, t) {
		return X(vy(this, e?.api_version, e?.page_size, e?.page_token, t));
	}
	create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return X(fy(this, r, n, t));
	}
	delete(e, t, n) {
		return X(my(this, e, t?.api_version, n));
	}
	get(e, t, n) {
		return X(gy(this, e, t?.api_version, n));
	}
	update(e, t, n) {
		let { api_version: r, update_mask: i } = t, a = C(t, ["api_version", "update_mask"]);
		return X(wy(this, e, a, r, i, n));
	}
	ping(e, t, n, r) {
		return X(by(this, e, t, n, r));
	}
	rotateSigningSecret(e, t, n, r) {
		return X(Sy(this, e, t, n, r));
	}
}, e2 = class extends a_ {
	get environments() {
		return this._environments ??= new y0(this._options);
	}
	get agents() {
		return this._agents ??= new _1(this._options);
	}
	get credentials() {
		return this._credentials ??= new t0(this._options);
	}
	get decisions() {
		return this._decisions ??= new i0(this._options);
	}
	get interactions() {
		return this._interactions ??= new mv(this._options);
	}
	get triggers() {
		return this._triggers ??= new ny(this._options);
	}
	get voices() {
		return this._voices ??= new dy(this._options);
	}
	get webhooks() {
		return this._webhooks ??= new Ey(this._options);
	}
};
function t2(e, t, n, r = {}, i) {
	return xe(e, t, n, r, i, vp);
}
function n2(e, t, n = {}, r) {
	return ot(e, t, n, r);
}
var r2 = /* @__PURE__ */ new Set(["lyria-3-pro-preview", "lyria-3-clip-preview"]);
function i2(e) {
	let t = e.getBaseUrl();
	if (!t) throw Error("Base URL must be set.");
	return t.replace(/\/+$/, "");
}
function Z(e, t = {}) {
	let { timeout: n } = t, r = C(t, ["timeout"]), i = r.http_client ? void 0 : e.getFetch?.call(e), a = r.http_client ?? (i ? new vh({ fetcher: i }) : void 0), o = r.timeout_ms ?? n ?? e.getTimeout?.call(e);
	return new e2(Object.assign(Object.assign({}, r), {
		http_client: a,
		api_version: r.api_version ?? function(e) {
			let t = e.getApiVersion().replace(/^\/+|\/+$/g, ""), n = e.getProject(), r = e.getLocation();
			return e.isVertexAI() && t && n && r ? `${t}/projects/${encodeURIComponent(n)}/locations/${encodeURIComponent(r)}` : t;
		}(e),
		security: r.security ?? new bp({
			defaultHeaders: Object.assign(Object.assign({}, e.getDefaultHeaders?.call(e)), e.getHeaders?.call(e)),
			getAuthHeaders: (t) => e.getAuthHeaders(t)
		}),
		server_url: r.server_url ?? i2(e),
		timeout_ms: o
	}));
}
var a2 = class {
	constructor(e, t = () => !1) {
		this.resolveClient = e, this.isVertexAI = t;
	}
	async create(e, t = {}, n) {
		if (O(), this.isVertexAI()) throw new A("Live Interactions is currently Gemini API only.");
		let r = t ?? {}, { api_version: i } = r, a = C(r, ["api_version"]);
		return $(lv(this.resolveClient(i), e, a, i, Q(n)));
	}
	async delete(e, t, n = {}, r) {
		if (O(), this.isVertexAI()) throw new A("Live Interactions is currently Gemini API only.");
		let i = t.startsWith("auth_tokens/") ? t.slice(12) : t;
		return $(dv(this.resolveClient(n?.api_version), e, i, n?.api_version, Q(r)));
	}
}, o2 = class {
	constructor(e, t) {
		this.parentClient = e, this.webSocketFactory = t, this.authTokens = new a2((e) => this.getClient(e), () => this.parentClient.isVertexAI());
	}
	async create(e, t) {
		let { api_version: n, automatic_continuation: r } = e, i = of(C(e, ["api_version", "automatic_continuation"]), r), a = new rf(t?.timeout_ms ?? t?.timeout, { enabled: i.enableContinuation }), o = () => {
			if (!a.bounded) return t;
			let e = t ?? {}, { timeout: n } = e, r = C(e, ["timeout"]);
			return Object.assign(Object.assign({}, r), { timeout_ms: a.hopTimeoutMs() });
		}, s = this.getClient(n);
		if (i.stream) {
			let e = async (e, t) => p2(await f2(() => s.interactions.create(Object.assign(Object.assign({}, sf(i, e, t)), {
				stream: !0,
				api_version: n
			}), Q(o(), !0)))), t = await e();
			return i.enableContinuation ? h2(yf(t, e, {
				initialContinuationToken: i.callerToken,
				isConnectionError: (e) => e instanceof b && !(e instanceof vm),
				isFatalError: (e) => e instanceof vm,
				wrapIterationError: m2,
				deadline: a,
				store: i.body.store !== !1
			})) : i.callerToken ? t : h2(uf(t));
		}
		let c = async (e, t) => $(rv(s, sf(i, e, t), n, Q(o()))), l = await c();
		if (i.enableContinuation) return await wf(l, c, {
			initialContinuationToken: i.callerToken,
			normalizeInteraction: v2,
			finalizeInteraction: b2,
			deadline: a,
			store: i.body.store !== !1
		});
		let u = _2(l);
		return i.callerToken || lf(u), u;
	}
	connect(e, t = {}, n) {
		return O(), t.transport === "webrtc" || t.transport instanceof it ? n2(this.parentClient, e, t, n) : t2(this.parentClient, this.webSocketFactory, e, t, n);
	}
	async get(e, t = {}, n) {
		let { api_version: r, stream: i = !1, last_event_id: a, include_input: o } = t ?? {};
		return i === !0 ? p2(await f2(() => this.getClient(r).interactions.get(e, {
			stream: i,
			last_event_id: a,
			include_input: o,
			api_version: r
		}, Q(n, !0)))) : _2(await $(sv(this.getClient(r), e, r, o, a, i, Q(n))));
	}
	async delete(e, t = {}, n) {
		return f2(() => this.getClient(t?.api_version).interactions.delete(e, { api_version: t?.api_version }, Q(n)));
	}
	async cancel(e, t = {}, n) {
		return _2(await $(tv(this.getClient(t?.api_version), e, t?.api_version, Q(n))));
	}
	getClient(e) {
		return e ? Z(this.parentClient, { api_version: e }) : (this.sdk ??= Z(this.parentClient), this.sdk);
	}
}, s2 = class {
	constructor(e) {
		this.resolveClient = e;
	}
	async create(e = {}, t) {
		let n = e ?? {}, { api_version: r } = n, i = C(n, ["api_version"]);
		return $(o1(this.resolveClient(r), i, r, Q(t)));
	}
	async list(e = {}, t) {
		let { api_version: n, page_size: r, page_token: i } = e ?? {};
		return $(f1(this.resolveClient(n), n, r, i, Q(t)));
	}
	async get(e, t = {}, n) {
		return $(u1(this.resolveClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	async update(e, t = {}, n) {
		let r = t ?? {}, { api_version: i, update_mask: a } = r, o = C(r, ["api_version", "update_mask"]);
		return $(m1(this.resolveClient(i), e, o, i, a, Q(n)));
	}
	async delete(e, t = {}, n) {
		return $(c1(this.resolveClient(t?.api_version), e, t?.api_version, Q(n)));
	}
}, c2 = class {
	constructor(e) {
		this.parentClient = e, this.templates = new s2((e) => this.getClient(e));
	}
	async create(e = {}, t) {
		let n = e ?? {}, { api_version: r } = n, i = C(n, ["api_version"]);
		return $(C_(this.getClient(r), i, r, Q(t)));
	}
	async list(e = {}, t) {
		let { api_version: n, page_size: r, page_token: i, template: a } = e ?? {};
		return $(n1(this.getClient(n), n, r, i, a, Q(t)));
	}
	async get(e, t = {}, n) {
		return $(e1(this.getClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	async update(e, t = {}, n) {
		let r = t ?? {}, { api_version: i, update_mask: a } = r, o = C(r, ["api_version", "update_mask"]);
		return $(i1(this.getClient(i), e, o, i, a, Q(n)));
	}
	async delete(e, t = {}, n) {
		return $(T_(this.getClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	getClient(e) {
		return e ? Z(this.parentClient, { api_version: e }) : (this.sdk ??= Z(this.parentClient), this.sdk);
	}
}, l2 = class {
	constructor(e) {
		this.parentClient = e;
	}
	async create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return $(fy(this.getClient(), r, n, Q(t)));
	}
	async list(e = {}, t) {
		let { api_version: n, page_size: r, page_token: i } = e ?? {};
		return $(vy(this.getClient(), n, r, i, Q(t)));
	}
	async get(e, t = {}, n) {
		return $(gy(this.getClient(), e, t?.api_version, Q(n)));
	}
	async update(e, t = {}, n) {
		let r = t ?? {}, { api_version: i, update_mask: a } = r, o = C(r, ["api_version", "update_mask"]);
		return $(wy(this.getClient(), e, o, i, a, Q(n)));
	}
	async delete(e, t = {}, n) {
		return $(my(this.getClient(), e, t?.api_version, Q(n)));
	}
	async rotateSigningSecret(e, t = {}, n) {
		let r = t ?? {}, { api_version: i } = r, a = C(r, ["api_version"]);
		return $(Sy(this.getClient(), e, a, i, Q(n)));
	}
	async ping(e, t = void 0, n) {
		let { api_version: r, body: i } = t ?? {};
		return $(by(this.getClient(), e, r, i, Q(n)));
	}
	getClient() {
		return this.sdk ??= Z(this.parentClient), this.sdk;
	}
}, u2 = class {
	constructor(e) {
		this.parentClient = e;
	}
	async create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return $(hv(this.getClient(n), r, n, Q(t)));
	}
	async list(e = {}, t) {
		let { api_version: n, filter: r, page_size: i, page_token: a } = e ?? {};
		return $(Cv(this.getClient(n), n, r, i, a, Q(t)));
	}
	async get(e, t = {}, n) {
		return $(yv(this.getClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	async update(e, t, n) {
		let { api_version: r } = t, i = C(t, ["api_version"]);
		return $(ey(this.getClient(r), e, i, r, Q(n)));
	}
	async delete(e, t = {}, n) {
		return $(_v(this.getClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	async run(e, t = {}, n) {
		return $(Tv(this.getClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	async listExecutions(e, t = {}, n) {
		let { api_version: r, page_size: i, page_token: a } = t ?? {};
		return $(xv(this.getClient(r), e, r, i, a, Q(n)));
	}
	getClient(e) {
		return e ? Z(this.parentClient, { api_version: e }) : (this.sdk ??= Z(this.parentClient), this.sdk);
	}
};
function Q(e, t = !1) {
	if (!e && !t) return;
	let n = e ?? {}, { timeout: r, maxRetries: i, defaultBaseURL: a, query: o, body: s, fetchOptions: c } = n, l = C(n, [
		"timeout",
		"maxRetries",
		"defaultBaseURL",
		"query",
		"body",
		"fetchOptions"
	]), u = Object.assign({}, l);
	y2(o) ? u.extra_query = o : d2("query", o), y2(s) ? u.extra_body = s : d2("body", s);
	let d = l.fetch_options ?? c;
	d && (u.fetch_options = d);
	let f = l.server_url ?? a;
	f && (u.server_url = f);
	let p = l.timeout_ms ?? r;
	if (p !== void 0 && (u.timeout_ms = p), i !== void 0 && (u.retries = {
		strategy: "attempt-count-backoff",
		retryConnectionErrors: !0,
		maxRetries: i
	}), t) {
		let e = new Headers(u.headers ?? d?.headers);
		e.set("Accept", "text/event-stream"), u.headers = e;
	}
	return u;
}
function d2(e, t) {
	t != null && console.warn(`GoogleGenAI.interactions: request option ${e} is not supported by the Google GenAI interactions bridge and will be ignored.`);
}
async function $(e) {
	let [t, n] = await e.$inspect();
	if (!t.ok) throw th(t.error);
	return function(e, t) {
		return !y2(e) || t.status !== "complete" ? e : Object.assign(Object.assign({}, e), { sdkHttpResponse: g2(t.response, e) });
	}(t.value, n);
}
async function f2(e) {
	try {
		return await e();
	} catch (e) {
		throw th(e);
	}
}
function p2(e) {
	let t = e;
	return new Proxy(e, { get(e, n) {
		if (n !== Symbol.asyncIterator) {
			let t = Reflect.get(e, n, e);
			return typeof t == "function" ? t.bind(e) : t;
		}
		return function() {
			let e = t[Symbol.asyncIterator]();
			return {
				async next(...t) {
					try {
						return await e.next(...t);
					} catch (e) {
						throw th(e);
					}
				},
				async return(t) {
					if (!e.return) return {
						done: !0,
						value: t
					};
					try {
						return await e.return(t);
					} catch (e) {
						throw th(e);
					}
				},
				async throw(t) {
					if (!e.throw) throw th(t);
					try {
						return await e.throw(t);
					} catch (e) {
						throw th(e);
					}
				},
				[Symbol.asyncIterator]() {
					return this;
				}
			};
		};
	} });
}
function m2(e) {
	let t = th(e);
	return t instanceof y || t instanceof nf ? t : t instanceof Error && t.name === "AbortError" ? new vm({ message: t.message }) : new b({
		message: t instanceof Error ? t.message : String(t),
		cause: t
	});
}
function h2(e) {
	let t = e[Symbol.asyncIterator](), n = new ReadableStream({
		async pull(e) {
			let n = await t.next();
			n.done ? e.close() : e.enqueue(n.value);
		},
		async cancel() {
			await t.return?.call(t);
		}
	}, { highWaterMark: 0 });
	return Object.setPrototypeOf(n, uh.prototype), n;
}
function g2(e, t) {
	let n = {};
	for (let [t, r] of e.headers.entries()) n[t] = r;
	return {
		headers: n,
		responseInternal: e,
		json: async () => t
	};
}
function _2(e) {
	let t = v2(e);
	return t ? b2(t) : e;
}
function v2(e) {
	if (y2(e)) {
		if (Array.isArray(e.steps)) return e;
		if (function(e) {
			let t = e.model;
			return typeof t == "string" && r2.has(t);
		}(e)) {
			let t = e.outputs;
			if (Array.isArray(t)) {
				let { outputs: n } = e, r = C(e, ["outputs"]);
				return Object.assign(Object.assign({}, r), { steps: [{
					type: "model_output",
					content: t
				}] });
			}
		}
		return Object.assign(Object.assign({}, e), { steps: [] });
	}
}
function y2(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function b2(e) {
	let t = Object.assign(Object.assign({}, e), {
		created: x2(e.created),
		updated: x2(e.updated)
	}), n = t.steps ?? [], r = [], i = !1, a, o, s;
	e: for (let e = n.length - 1; e >= 0; e--) {
		let t = n[e];
		if (t.type === "user_input") break;
		if (t.type === "thought") continue;
		if (t.type !== "model_output") {
			if (i) break;
			continue;
		}
		if (!t.content) continue;
		let a = t.content;
		for (let e = a.length - 1; e >= 0; e--) {
			let t = a[e];
			if (t.type === "text") i = !0, r.push(t.text ?? "");
			else if (i) break e;
		}
	}
	for (let e = n.length - 1; e >= 0; e--) {
		let t = n[e];
		if (t.type === "user_input") break;
		if (t.type === "model_output" && t.content) for (let e = t.content.length - 1; e >= 0; e--) {
			let n = t.content[e];
			n.type === "image" && !a && (a = n), n.type === "audio" && !o && (o = n), n.type === "video" && !s && (s = n);
		}
	}
	let c = r.reverse().join("");
	return Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({}, t), c && { output_text: c }), a ? { output_image: a } : {}), o ? { output_audio: o } : {}), s ? { output_video: s } : {});
}
function x2(e) {
	return e instanceof Date ? e.toISOString() : e;
}
function S2(e) {
	return {
		txt: "text/plain",
		json: "application/json",
		js: "text/javascript",
		mjs: "text/javascript",
		ts: "text/plain",
		py: "text/x-python",
		html: "text/html",
		htm: "text/html",
		css: "text/css",
		csv: "text/csv",
		xml: "application/xml",
		png: "image/png",
		jpg: "image/jpeg",
		jpeg: "image/jpeg",
		gif: "image/gif",
		webp: "image/webp",
		svg: "image/svg+xml",
		pdf: "application/pdf",
		zip: "application/zip",
		tar: "application/x-tar",
		gz: "application/gzip"
	}[e.slice(e.lastIndexOf(".") + 1).toLowerCase()];
}
var C2 = class {
	constructor(e, t) {
		this.resolveClient = e, this.parentClient = t;
	}
	async list(e, t) {
		return $(p0(this.resolveClient(e.api_version), e.environment, e.path, e.api_version, e.page_size, e.page_token, e.recursive, Q(t)));
	}
	async download(e, t) {
		let n = e.environment;
		if (!n) throw Error("environment is required.");
		let r = `${n.startsWith("environments/") ? n : `environments/${n}`}/files/${e.path.replace(/^\/+/, "")}`, i = this.parentClient;
		if (!i || typeof i.request != "function") throw Error("apiClient is required to download files.");
		let a = await i.request({
			path: r,
			httpMethod: "GET",
			queryParams: { alt: "media" },
			httpOptions: Object.assign(Object.assign({}, t?.httpOptions), { apiVersion: e.api_version ?? t?.httpOptions?.apiVersion })
		});
		if (a && a.responseInternal && typeof a.responseInternal.arrayBuffer == "function") {
			let e = await a.responseInternal.arrayBuffer();
			return new Uint8Array(e);
		}
		throw Error("Unexpected response type from download");
	}
	async upload(e, t) {
		let n = e.environment;
		if (!n) throw Error("environment is required.");
		n.startsWith("environments/") || `${n}`;
		let r = e.path.replace(/^\/+/, ""), i = this.parentClient;
		if (!i || typeof i.request != "function") throw Error("apiClient is required to upload files.");
		let a, o = 0, s = e.mime_type;
		if (typeof e.file == "string") {
			let t;
			try {
				let n = globalThis.require;
				n && (t = n("fs").readFileSync(e.file));
			} catch {}
			if (!t && globalThis.process !== void 0) try {
				let n = globalThis.process.mainModule?.require ?? globalThis.require;
				n && (t = n("fs").readFileSync(e.file));
			} catch {}
			if (t) a = new Uint8Array(t.buffer, t.byteOffset, t.byteLength), o = a.byteLength;
			else throw Error(`Unable to read file from path "${e.file}". File path string inputs are only supported in Node.js environments.`);
			s ||= S2(e.file);
		} else if (typeof Blob < "u" && e.file instanceof Blob) a = e.file, o = e.file.size, !s && e.file.type && (s = e.file.type);
		else if (e.file instanceof Uint8Array || e.file instanceof ArrayBuffer) a = e.file instanceof ArrayBuffer ? new Uint8Array(e.file) : e.file, o = a.byteLength;
		else if (globalThis.Buffer !== void 0 && typeof globalThis.Buffer.isBuffer == "function" && globalThis.Buffer.isBuffer(e.file)) {
			let t = e.file;
			a = new Uint8Array(t.buffer, t.byteOffset, t.byteLength), o = a.byteLength;
		} else throw Error("Unsupported file type for upload.");
		s ||= "application/octet-stream";
		let c = n.startsWith("environments/") ? n.replace(/^environments\//, "") : n, [l, u] = await g0(this.resolveClient(e.api_version), c, r, "start", o, s, "resumable", e.api_version, e.extract, e.overwrite, Q(t)).$inspect();
		if (!l.ok) throw th(l.error);
		let d = u.status === "complete" ? (u.response?.headers)?.get("x-goog-upload-url") ?? (u.response?.headers)?.get("X-Goog-Upload-URL") : void 0;
		if (!d) throw Error("Failed to get upload URL from upload handshake response.");
		let f = 0, p, m = a instanceof Blob ? a : new Blob([a]), h;
		for (; f < o || o === 0 && f === 0;) {
			let e = Math.min(f + 8388608, o), n = m.slice(f, e), r = e >= o, a = r ? "upload, finalize" : "upload";
			if (p = await i.request({
				path: "",
				body: n,
				httpMethod: "POST",
				httpOptions: Object.assign(Object.assign({}, t?.httpOptions), {
					apiVersion: "",
					baseUrl: d,
					headers: Object.assign(Object.assign({}, t?.httpOptions?.headers || {}), {
						"X-Goog-Upload-Command": a,
						"X-Goog-Upload-Offset": `${f}`
					})
				})
			}), f = e, r) break;
		}
		if (p && typeof p.json == "function" ? h = await p.json() : p && p.responseInternal && typeof p.responseInternal.json == "function" && (h = await p.responseInternal.json()), h && typeof h == "object") {
			if (Array.isArray(h.files)) return h;
			if (h.name || h.path) return { files: [h] };
			if (h.file && typeof h.file == "object") return { files: [h.file] };
		}
		return h;
	}
}, w2 = class {
	constructor(e) {
		this.parentClient = e, this.files = new C2((e) => this.getClient(e), this.parentClient);
	}
	async create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return $(a0(this.getClient(n), r, n, Q(t)));
	}
	async list(e = {}, t) {
		let { api_version: n, mode: r, page_size: i, page_token: a } = e ?? {};
		return $(d0(this.getClient(n), n, r, i, a, Q(t)));
	}
	async get(e, t = {}, n) {
		return $(l0(this.getClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	async delete(e, t = {}, n) {
		return $(s0(this.getClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	getClient(e) {
		return e ? Z(this.parentClient, { api_version: e }) : (this.sdk ??= Z(this.parentClient), this.sdk);
	}
}, T2 = class {
	constructor(e) {
		this.parentClient = e;
	}
	async create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return $(v1(this.getClient(n), r, n, Q(t)));
	}
	async list(e = {}, t) {
		let { api_version: n, page_size: r, page_token: i } = e ?? {};
		return $(w1(this.getClient(n), n, r, i, Q(t)));
	}
	async get(e, t = {}, n) {
		return $(S1(this.getClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	async update(e, t, n) {
		let { api_version: r, update_mask: i } = t, a = C(t, ["api_version", "update_mask"]);
		return $(E1(this.getClient(r), e, a, r, i, Q(n)));
	}
	async delete(e, t = {}, n) {
		return $(b1(this.getClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	getClient(e) {
		return e ? Z(this.parentClient, { api_version: e }) : (this.sdk ??= Z(this.parentClient), this.sdk);
	}
}, E2 = class {
	constructor(e) {
		this.parentClient = e;
	}
	async create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return $(ry(this.getClient(n), r, n, Q(t)));
	}
	async list(e = {}, t) {
		let { api_version: n, accent: r, contexts: i, gender: a, language_code: o, page_size: s, page_token: c, persona: l, pitch: u, region_code: d, search: f, type: p } = e ?? {};
		return $(ly(this.getClient(n), n, r, i, a, o, s, c, l, u, d, f, p, Q(t)));
	}
	async get(e, t = {}, n) {
		return $(sy(this.getClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	async delete(e, t = {}, n) {
		return $(ay(this.getClient(t?.api_version), e, t?.api_version, Q(n)));
	}
	getClient(e) {
		return e ? Z(this.parentClient, { api_version: e }) : (this.sdk ??= Z(this.parentClient), this.sdk);
	}
}, e4 = class {
	constructor(e) {
		this.parentClient = e;
	}
	async create(e, t) {
		let { api_version: n } = e, r = C(e, ["api_version"]);
		return $(n0(this.getClient(n), r, n, Q(t)));
	}
	getClient(e) {
		return e ? Z(this.parentClient, { api_version: e }) : (this.sdk ??= Z(this.parentClient), this.sdk);
	}
};
function t4(e) {
	let t = {}, n = N(e, ["apiKey"]);
	if (n != null && M(t, ["apiKey"], n), N(e, ["apiKeyConfig"]) !== void 0) throw Error("apiKeyConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["authType"]) !== void 0) throw Error("authType parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["googleServiceAccountConfig"]) !== void 0) throw Error("googleServiceAccountConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["httpBasicAuthConfig"]) !== void 0) throw Error("httpBasicAuthConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["oauthConfig"]) !== void 0) throw Error("oauthConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["oidcConfig"]) !== void 0) throw Error("oidcConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function n4(e) {
	let t = {}, n = N(e, ["parts"]);
	if (n != null) {
		let e = n;
		Array.isArray(e) && (e = e.map((e) => C4(e))), M(t, ["parts"], e);
	}
	let r = N(e, ["role"]);
	return r != null && M(t, ["role"], r), t;
}
function r4(e) {
	let t = {}, n = N(e, ["parts"]);
	if (n != null) {
		let e = n;
		Array.isArray(e) && (e = e.map((e) => w4(e))), M(t, ["parts"], e);
	}
	let r = N(e, ["role"]);
	return r != null && M(t, ["role"], r), t;
}
function i4(e) {
	let t = {}, n = N(e, ["args"]);
	n != null && M(t, ["args"], n);
	let r = N(e, ["id"]);
	r != null && M(t, ["id"], r);
	let i = N(e, ["name"]);
	if (i != null && M(t, ["name"], i), N(e, ["partialArgs"]) !== void 0) throw Error("partialArgs parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["willContinue"]) !== void 0) throw Error("willContinue parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function a4(e) {
	let t = {}, n = N(e, ["modelSelectionConfig"]);
	n != null && M(t, ["modelConfig"], n);
	let r = N(e, ["responseJsonSchema"]);
	r != null && M(t, ["responseJsonSchema"], So(r));
	let i = N(e, ["audioTranscriptionConfig"]);
	i != null && M(t, ["audioTranscriptionConfig"], i);
	let a = N(e, ["audioTimestamp"]);
	a != null && M(t, ["audioTimestamp"], a);
	let o = N(e, ["candidateCount"]);
	o != null && M(t, ["candidateCount"], o);
	let s = N(e, ["enableAffectiveDialog"]);
	s != null && M(t, ["enableAffectiveDialog"], s);
	let c = N(e, ["frequencyPenalty"]);
	c != null && M(t, ["frequencyPenalty"], c);
	let l = N(e, ["logprobs"]);
	l != null && M(t, ["logprobs"], l);
	let u = N(e, ["maxOutputTokens"]);
	u != null && M(t, ["maxOutputTokens"], u);
	let d = N(e, ["mediaResolution"]);
	d != null && M(t, ["mediaResolution"], d);
	let f = N(e, ["presencePenalty"]);
	f != null && M(t, ["presencePenalty"], f);
	let p = N(e, ["responseFormat"]);
	if (p != null) {
		let e = p;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["responseFormat"], e);
	}
	let m = N(e, ["responseLogprobs"]);
	m != null && M(t, ["responseLogprobs"], m);
	let h = N(e, ["responseMimeType"]);
	h != null && M(t, ["responseMimeType"], h);
	let g = N(e, ["responseModalities"]);
	g != null && M(t, ["responseModalities"], g);
	let _ = N(e, ["responseSchema"]);
	_ != null && M(t, ["responseSchema"], _);
	let v = N(e, ["routingConfig"]);
	v != null && M(t, ["routingConfig"], v);
	let y = N(e, ["seed"]);
	y != null && M(t, ["seed"], y);
	let b = N(e, ["speechConfig"]);
	b != null && M(t, ["speechConfig"], n3(b));
	let x = N(e, ["stopSequences"]);
	x != null && M(t, ["stopSequences"], x);
	let S = N(e, ["temperature"]);
	S != null && M(t, ["temperature"], S);
	let C = N(e, ["thinkingConfig"]);
	C != null && M(t, ["thinkingConfig"], C);
	let w = N(e, ["topK"]);
	w != null && M(t, ["topK"], w);
	let T = N(e, ["topP"]);
	if (T != null && M(t, ["topP"], T), N(e, ["enableEnhancedCivicAnswers"]) !== void 0) throw Error("enableEnhancedCivicAnswers parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	let E = N(e, ["translationConfig"]);
	return E != null && M(t, ["translationConfig"], E), t;
}
function o4(e) {
	let t = {}, n = N(e, ["authConfig"]);
	n != null && M(t, ["authConfig"], t4(n));
	let r = N(e, ["enableWidget"]);
	if (r != null && M(t, ["enableWidget"], r), N(e, ["groundingTypes"]) !== void 0) throw Error("groundingTypes parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function s4(e) {
	let t = {};
	if (N(e, ["blockingConfidence"]) !== void 0) throw Error("blockingConfidence parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["excludeDomains"]) !== void 0) throw Error("excludeDomains parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let n = N(e, ["searchTypes"]);
	n != null && M(t, ["searchTypes"], n);
	let r = N(e, ["timeRangeFilter"]);
	return r != null && M(t, ["timeRangeFilter"], r), t;
}
function c4(e) {
	let t = {}, n = N(e, ["systemInstruction"]);
	n != null && M(t, ["systemInstruction"], n4(F(n)));
	let r = N(e, ["tools"]);
	return r != null && M(t, ["tools"], u4(r)), t;
}
function l4(e) {
	let t = {}, n = N(e, ["systemInstruction"]);
	n != null && M(t, ["systemInstruction"], r4(F(n)));
	let r = N(e, ["tools"]);
	return r != null && M(t, ["tools"], d4(r)), t;
}
function u4(e) {
	let t = {}, n = N(e, ["tools"]);
	if (n != null) {
		let e = Eo(n);
		Array.isArray(e) && (e = e.map((e) => a3(To(e)))), M(t, ["tools"], e);
	}
	return t;
}
function d4(e) {
	let t = {}, n = N(e, ["tools"]);
	if (n != null) {
		let e = Eo(n);
		Array.isArray(e) && (e = e.map((e) => o3(To(e)))), M(t, ["tools"], e);
	}
	return t;
}
function f4(e, t) {
	let n = {}, r = N(e, ["generationConfig"]);
	t !== void 0 && r != null && M(t, ["setup", "generationConfig"], r);
	let i = N(e, ["responseModalities"]);
	t !== void 0 && i != null && M(t, [
		"setup",
		"generationConfig",
		"responseModalities"
	], i);
	let a = N(e, ["temperature"]);
	t !== void 0 && a != null && M(t, [
		"setup",
		"generationConfig",
		"temperature"
	], a);
	let o = N(e, ["topP"]);
	t !== void 0 && o != null && M(t, [
		"setup",
		"generationConfig",
		"topP"
	], o);
	let s = N(e, ["topK"]);
	t !== void 0 && s != null && M(t, [
		"setup",
		"generationConfig",
		"topK"
	], s);
	let c = N(e, ["maxOutputTokens"]);
	t !== void 0 && c != null && M(t, [
		"setup",
		"generationConfig",
		"maxOutputTokens"
	], c);
	let l = N(e, ["mediaResolution"]);
	t !== void 0 && l != null && M(t, [
		"setup",
		"generationConfig",
		"mediaResolution"
	], l);
	let u = N(e, ["seed"]);
	t !== void 0 && u != null && M(t, [
		"setup",
		"generationConfig",
		"seed"
	], u);
	let d = N(e, ["speechConfig"]);
	t !== void 0 && d != null && M(t, [
		"setup",
		"generationConfig",
		"speechConfig"
	], wo(d));
	let f = N(e, ["thinkingConfig"]);
	t !== void 0 && f != null && M(t, [
		"setup",
		"generationConfig",
		"thinkingConfig"
	], f);
	let p = N(e, ["enableAffectiveDialog"]);
	t !== void 0 && p != null && M(t, [
		"setup",
		"generationConfig",
		"enableAffectiveDialog"
	], p);
	let m = N(e, ["systemInstruction"]);
	t !== void 0 && m != null && M(t, ["setup", "systemInstruction"], n4(F(m)));
	let h = N(e, ["tools"]);
	if (t !== void 0 && h != null) {
		let e = Eo(h);
		Array.isArray(e) && (e = e.map((e) => a3(To(e)))), M(t, ["setup", "tools"], e);
	}
	let g = N(e, ["sessionResumption"]);
	t !== void 0 && g != null && M(t, ["setup", "sessionResumption"], e3(g));
	let _ = N(e, ["inputAudioTranscription"]);
	t !== void 0 && _ != null && M(t, ["setup", "inputAudioTranscription"], _);
	let v = N(e, ["outputAudioTranscription"]);
	t !== void 0 && v != null && M(t, ["setup", "outputAudioTranscription"], v);
	let y = N(e, ["realtimeInputConfig"]);
	t !== void 0 && y != null && M(t, ["setup", "realtimeInputConfig"], y);
	let b = N(e, ["contextWindowCompression"]);
	t !== void 0 && b != null && M(t, ["setup", "contextWindowCompression"], b);
	let x = N(e, ["proactivity"]);
	if (t !== void 0 && x != null && M(t, ["setup", "proactivity"], x), N(e, ["explicitVadSignal"]) !== void 0) throw Error("explicitVadSignal parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let S = N(e, ["avatarConfig"]);
	t !== void 0 && S != null && M(t, ["setup", "avatarConfig"], S);
	let C = N(e, ["safetySettings"]);
	if (t !== void 0 && C != null) {
		let e = C;
		Array.isArray(e) && (e = e.map((e) => E4(e))), M(t, ["setup", "safetySettings"], e);
	}
	let w = N(e, ["translationConfig"]);
	t !== void 0 && w != null && M(t, [
		"setup",
		"generationConfig",
		"translationConfig"
	], w);
	let T = N(e, ["labels"]);
	return t !== void 0 && T != null && M(t, ["setup", "labels"], T), n;
}
function p4(e, t) {
	let n = {}, r = N(e, ["generationConfig"]);
	t !== void 0 && r != null && M(t, ["setup", "generationConfig"], a4(r));
	let i = N(e, ["responseModalities"]);
	t !== void 0 && i != null && M(t, [
		"setup",
		"generationConfig",
		"responseModalities"
	], i);
	let a = N(e, ["temperature"]);
	t !== void 0 && a != null && M(t, [
		"setup",
		"generationConfig",
		"temperature"
	], a);
	let o = N(e, ["topP"]);
	t !== void 0 && o != null && M(t, [
		"setup",
		"generationConfig",
		"topP"
	], o);
	let s = N(e, ["topK"]);
	t !== void 0 && s != null && M(t, [
		"setup",
		"generationConfig",
		"topK"
	], s);
	let c = N(e, ["maxOutputTokens"]);
	t !== void 0 && c != null && M(t, [
		"setup",
		"generationConfig",
		"maxOutputTokens"
	], c);
	let l = N(e, ["mediaResolution"]);
	t !== void 0 && l != null && M(t, [
		"setup",
		"generationConfig",
		"mediaResolution"
	], l);
	let u = N(e, ["seed"]);
	t !== void 0 && u != null && M(t, [
		"setup",
		"generationConfig",
		"seed"
	], u);
	let d = N(e, ["speechConfig"]);
	t !== void 0 && d != null && M(t, [
		"setup",
		"generationConfig",
		"speechConfig"
	], n3(wo(d)));
	let f = N(e, ["thinkingConfig"]);
	t !== void 0 && f != null && M(t, [
		"setup",
		"generationConfig",
		"thinkingConfig"
	], f);
	let p = N(e, ["enableAffectiveDialog"]);
	t !== void 0 && p != null && M(t, [
		"setup",
		"generationConfig",
		"enableAffectiveDialog"
	], p);
	let m = N(e, ["systemInstruction"]);
	t !== void 0 && m != null && M(t, ["setup", "systemInstruction"], r4(F(m)));
	let h = N(e, ["tools"]);
	if (t !== void 0 && h != null) {
		let e = Eo(h);
		Array.isArray(e) && (e = e.map((e) => o3(To(e)))), M(t, ["setup", "tools"], e);
	}
	let g = N(e, ["sessionResumption"]);
	t !== void 0 && g != null && M(t, ["setup", "sessionResumption"], g);
	let _ = N(e, ["inputAudioTranscription"]);
	t !== void 0 && _ != null && M(t, ["setup", "inputAudioTranscription"], _);
	let v = N(e, ["outputAudioTranscription"]);
	t !== void 0 && v != null && M(t, ["setup", "outputAudioTranscription"], v);
	let y = N(e, ["realtimeInputConfig"]);
	t !== void 0 && y != null && M(t, ["setup", "realtimeInputConfig"], y);
	let b = N(e, ["contextWindowCompression"]);
	t !== void 0 && b != null && M(t, ["setup", "contextWindowCompression"], b);
	let x = N(e, ["proactivity"]);
	t !== void 0 && x != null && M(t, ["setup", "proactivity"], x);
	let S = N(e, ["explicitVadSignal"]);
	t !== void 0 && S != null && M(t, ["setup", "explicitVadSignal"], S);
	let C = N(e, ["avatarConfig"]);
	t !== void 0 && C != null && M(t, ["setup", "avatarConfig"], C);
	let w = N(e, ["safetySettings"]);
	if (t !== void 0 && w != null) {
		let e = w;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["setup", "safetySettings"], e);
	}
	let T = N(e, ["translationConfig"]);
	t !== void 0 && T != null && M(t, [
		"setup",
		"generationConfig",
		"translationConfig"
	], T);
	let E = N(e, ["labels"]);
	return t !== void 0 && E != null && M(t, ["setup", "labels"], E), n;
}
function m4(e, t) {
	let n = {}, r = N(t, ["model"]);
	r != null && M(n, ["setup", "model"], P(e, r));
	let i = N(t, ["config"]);
	return i != null && M(n, ["config"], f4(i, n)), n;
}
function h4(e, t) {
	let n = {}, r = N(t, ["model"]);
	r != null && M(n, ["setup", "model"], P(e, r));
	let i = N(t, ["config"]);
	return i != null && M(n, ["config"], p4(i, n)), n;
}
function g4(e) {
	let t = {}, n = N(e, ["musicGenerationConfig"]);
	return n != null && M(t, ["musicGenerationConfig"], n), t;
}
function _4(e) {
	let t = {}, n = N(e, ["weightedPrompts"]);
	if (n != null) {
		let e = n;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["weightedPrompts"], e);
	}
	return t;
}
function v4(e) {
	let t = {}, n = N(e, ["media"]);
	if (n != null) {
		let e = co(n);
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["mediaChunks"], e);
	}
	let r = N(e, ["audio"]);
	r != null && M(t, ["audio"], fo(r));
	let i = N(e, ["audioStreamEnd"]);
	i != null && M(t, ["audioStreamEnd"], i);
	let a = N(e, ["video"]);
	a != null && M(t, ["video"], uo(a));
	let o = N(e, ["text"]);
	o != null && M(t, ["text"], o);
	let s = N(e, ["activityStart"]);
	s != null && M(t, ["activityStart"], s);
	let c = N(e, ["activityEnd"]);
	return c != null && M(t, ["activityEnd"], c), t;
}
function y4(e) {
	let t = {}, n = N(e, ["media"]);
	if (n != null) {
		let e = co(n);
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["mediaChunks"], e);
	}
	let r = N(e, ["audio"]);
	r != null && M(t, ["audio"], fo(r));
	let i = N(e, ["audioStreamEnd"]);
	i != null && M(t, ["audioStreamEnd"], i);
	let a = N(e, ["video"]);
	a != null && M(t, ["video"], uo(a));
	let o = N(e, ["text"]);
	o != null && M(t, ["text"], o);
	let s = N(e, ["activityStart"]);
	s != null && M(t, ["activityStart"], s);
	let c = N(e, ["activityEnd"]);
	return c != null && M(t, ["activityEnd"], c), t;
}
function b4(e) {
	let t = {}, n = N(e, ["setupComplete"]);
	n != null && M(t, ["setupComplete"], n);
	let r = N(e, ["serverContent"]);
	r != null && M(t, ["serverContent"], r);
	let i = N(e, ["toolCall"]);
	i != null && M(t, ["toolCall"], i);
	let a = N(e, ["toolCallCancellation"]);
	a != null && M(t, ["toolCallCancellation"], a);
	let o = N(e, ["usageMetadata"]);
	o != null && M(t, ["usageMetadata"], s3(o));
	let s = N(e, ["goAway"]);
	s != null && M(t, ["goAway"], s);
	let c = N(e, ["sessionResumptionUpdate"]);
	c != null && M(t, ["sessionResumptionUpdate"], c);
	let l = N(e, ["voiceActivityDetectionSignal"]);
	l != null && M(t, ["voiceActivityDetectionSignal"], l);
	let u = N(e, ["voiceActivity"]);
	return u != null && M(t, ["voiceActivity"], c3(u)), t;
}
function x4(e) {
	let t = {};
	if (N(e, ["name"]) !== void 0) throw Error("name parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	if (N(e, ["streamableHttpTransport"]) !== void 0) throw Error("streamableHttpTransport parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return t;
}
function S4(e) {
	let t = {}, n = N(e, ["speakerVoiceConfigs"]);
	if (n != null) {
		let e = n;
		Array.isArray(e) && (e = e.map((e) => t3(e))), M(t, ["speakerVoiceConfigs"], e);
	}
	return t;
}
function C4(e) {
	let t = {}, n = N(e, ["mediaResolution"]);
	n != null && M(t, ["mediaResolution"], n);
	let r = N(e, ["toolCall"]);
	r != null && M(t, ["toolCall"], r);
	let i = N(e, ["toolResponse"]);
	i != null && M(t, ["toolResponse"], i);
	let a = N(e, ["audioTranscription"]);
	a != null && M(t, ["audioTranscription"], a);
	let o = N(e, ["codeExecutionResult"]);
	o != null && M(t, ["codeExecutionResult"], o);
	let s = N(e, ["executableCode"]);
	s != null && M(t, ["executableCode"], s);
	let c = N(e, ["fileData"]);
	c != null && M(t, ["fileData"], c);
	let l = N(e, ["functionCall"]);
	l != null && M(t, ["functionCall"], i4(l));
	let u = N(e, ["functionResponse"]);
	u != null && M(t, ["functionResponse"], u);
	let d = N(e, ["inlineData"]);
	d != null && M(t, ["inlineData"], d);
	let f = N(e, ["text"]);
	f != null && M(t, ["text"], f);
	let p = N(e, ["thought"]);
	p != null && M(t, ["thought"], p);
	let m = N(e, ["thoughtSignature"]);
	m != null && M(t, ["thoughtSignature"], m);
	let h = N(e, ["videoMetadata"]);
	h != null && M(t, ["videoMetadata"], h);
	let g = N(e, ["partMetadata"]);
	g != null && M(t, ["partMetadata"], g);
	let _ = N(e, ["mediaProcessing"]);
	_ != null && M(t, ["mediaProcessing"], _);
	let v = N(e, ["speechMetadata"]);
	v != null && M(t, ["speechMetadata"], v);
	let y = N(e, ["documentMetadata"]);
	y != null && M(t, ["documentMetadata"], y);
	let b = N(e, ["spreadsheetMetadata"]);
	b != null && M(t, ["spreadsheetMetadata"], b);
	let x = N(e, ["audioMetadata"]);
	x != null && M(t, ["audioMetadata"], x);
	let S = N(e, ["imageMetadata"]);
	return S != null && M(t, ["imageMetadata"], S), t;
}
function w4(e) {
	let t = {}, n = N(e, ["mediaResolution"]);
	n != null && M(t, ["mediaResolution"], n);
	let r = N(e, ["toolCall"]);
	r != null && M(t, ["toolCall"], r3(r));
	let i = N(e, ["toolResponse"]);
	i != null && M(t, ["toolResponse"], i3(i));
	let a = N(e, ["audioTranscription"]);
	a != null && M(t, ["audioTranscription"], a);
	let o = N(e, ["codeExecutionResult"]);
	o != null && M(t, ["codeExecutionResult"], o);
	let s = N(e, ["executableCode"]);
	s != null && M(t, ["executableCode"], s);
	let c = N(e, ["fileData"]);
	c != null && M(t, ["fileData"], c);
	let l = N(e, ["functionCall"]);
	l != null && M(t, ["functionCall"], l);
	let u = N(e, ["functionResponse"]);
	u != null && M(t, ["functionResponse"], u);
	let d = N(e, ["inlineData"]);
	d != null && M(t, ["inlineData"], d);
	let f = N(e, ["text"]);
	f != null && M(t, ["text"], f);
	let p = N(e, ["thought"]);
	p != null && M(t, ["thought"], p);
	let m = N(e, ["thoughtSignature"]);
	m != null && M(t, ["thoughtSignature"], m);
	let h = N(e, ["videoMetadata"]);
	if (h != null && M(t, ["videoMetadata"], h), N(e, ["partMetadata"]) !== void 0) throw Error("partMetadata parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	let g = N(e, ["mediaProcessing"]);
	g != null && M(t, ["mediaProcessing"], g);
	let _ = N(e, ["speechMetadata"]);
	_ != null && M(t, ["speechMetadata"], _);
	let v = N(e, ["documentMetadata"]);
	v != null && M(t, ["documentMetadata"], v);
	let y = N(e, ["spreadsheetMetadata"]);
	y != null && M(t, ["spreadsheetMetadata"], y);
	let b = N(e, ["audioMetadata"]);
	b != null && M(t, ["audioMetadata"], b);
	let x = N(e, ["imageMetadata"]);
	return x != null && M(t, ["imageMetadata"], x), t;
}
function T4(e) {
	let t = {}, n = N(e, ["mimeType"]);
	n != null && M(t, ["mimeType"], n);
	let r = N(e, ["voiceSampleAudio"]);
	if (r != null && M(t, ["voiceSampleAudio"], r), N(e, ["consentAudio"]) !== void 0) throw Error("consentAudio parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	if (N(e, ["voiceConsentSignature"]) !== void 0) throw Error("voiceConsentSignature parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return t;
}
function E4(e) {
	let t = {}, n = N(e, ["category"]);
	if (n != null && M(t, ["category"], n), N(e, ["method"]) !== void 0) throw Error("method parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let r = N(e, ["threshold"]);
	return r != null && M(t, ["threshold"], r), t;
}
function e3(e) {
	let t = {}, n = N(e, ["handle"]);
	if (n != null && M(t, ["handle"], n), N(e, ["transparent"]) !== void 0) throw Error("transparent parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function t3(e) {
	let t = {}, n = N(e, ["speaker"]);
	n != null && M(t, ["speaker"], n);
	let r = N(e, ["voiceConfig"]);
	return r != null && M(t, ["voiceConfig"], l3(r)), t;
}
function n3(e) {
	let t = {}, n = N(e, ["voiceConfig"]);
	n != null && M(t, ["voiceConfig"], l3(n));
	let r = N(e, ["languageCode"]);
	r != null && M(t, ["languageCode"], r);
	let i = N(e, ["multiSpeakerVoiceConfig"]);
	if (i != null && M(t, ["multiSpeakerVoiceConfig"], S4(i)), N(e, ["textNormalization"]) !== void 0) throw Error("textNormalization parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return t;
}
function r3(e) {
	let t = {}, n = N(e, ["id"]);
	n != null && M(t, ["id"], n);
	let r = N(e, ["toolType"]);
	r != null && M(t, ["toolType"], r);
	let i = N(e, ["args"]);
	if (i != null && M(t, ["args"], i), N(e, ["toolName"]) !== void 0) throw Error("toolName parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return t;
}
function i3(e) {
	let t = {}, n = N(e, ["id"]);
	n != null && M(t, ["id"], n);
	let r = N(e, ["toolType"]);
	r != null && M(t, ["toolType"], r);
	let i = N(e, ["response"]);
	return i != null && M(t, ["response"], i), t;
}
function a3(e) {
	let t = {};
	if (N(e, ["retrieval"]) !== void 0) throw Error("retrieval parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let n = N(e, ["googleMaps"]);
	n != null && M(t, ["googleMaps"], o4(n));
	let r = N(e, ["mcpServers"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["mcpServers"], e);
	}
	let i = N(e, ["codeExecution"]);
	i != null && M(t, ["codeExecution"], i);
	let a = N(e, ["computerUse"]);
	if (a != null && M(t, ["computerUse"], a), N(e, ["enterpriseWebSearch"]) !== void 0) throw Error("enterpriseWebSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["exaAiSearch"]) !== void 0) throw Error("exaAiSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let o = N(e, ["functionDeclarations"]);
	if (o != null) {
		let e = o;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["functionDeclarations"], e);
	}
	let s = N(e, ["googleSearch"]);
	s != null && M(t, ["googleSearch"], s4(s));
	let c = N(e, ["googleSearchRetrieval"]);
	if (c != null && M(t, ["googleSearchRetrieval"], c), N(e, ["parallelAiSearch"]) !== void 0) throw Error("parallelAiSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let l = N(e, ["urlContext"]);
	l != null && M(t, ["urlContext"], l);
	let u = N(e, ["fileSearch"]);
	return u != null && M(t, ["fileSearch"], u), t;
}
function o3(e) {
	let t = {}, n = N(e, ["retrieval"]);
	n != null && M(t, ["retrieval"], n);
	let r = N(e, ["googleMaps"]);
	r != null && M(t, ["googleMaps"], r);
	let i = N(e, ["mcpServers"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => x4(e))), M(t, ["mcpServers"], e);
	}
	let a = N(e, ["codeExecution"]);
	a != null && M(t, ["codeExecution"], a);
	let o = N(e, ["computerUse"]);
	o != null && M(t, ["computerUse"], o);
	let s = N(e, ["enterpriseWebSearch"]);
	s != null && M(t, ["enterpriseWebSearch"], s);
	let c = N(e, ["exaAiSearch"]);
	c != null && M(t, ["exaAiSearch"], c);
	let l = N(e, ["functionDeclarations"]);
	if (l != null) {
		let e = l;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["functionDeclarations"], e);
	}
	let u = N(e, ["googleSearch"]);
	u != null && M(t, ["googleSearch"], u);
	let d = N(e, ["googleSearchRetrieval"]);
	d != null && M(t, ["googleSearchRetrieval"], d);
	let f = N(e, ["parallelAiSearch"]);
	f != null && M(t, ["parallelAiSearch"], f);
	let p = N(e, ["urlContext"]);
	if (p != null && M(t, ["urlContext"], p), N(e, ["fileSearch"]) !== void 0) throw Error("fileSearch parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return t;
}
function s3(e) {
	let t = {}, n = N(e, ["candidatesTokenCount"]);
	n != null && M(t, ["responseTokenCount"], n);
	let r = N(e, ["candidatesTokensDetails"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["responseTokensDetails"], e);
	}
	let i = N(e, ["cacheTokensDetails"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["cacheTokensDetails"], e);
	}
	let a = N(e, ["cachedContentTokenCount"]);
	a != null && M(t, ["cachedContentTokenCount"], a);
	let o = N(e, ["promptTokenCount"]);
	o != null && M(t, ["promptTokenCount"], o);
	let s = N(e, ["promptTokensDetails"]);
	if (s != null) {
		let e = s;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["promptTokensDetails"], e);
	}
	let c = N(e, ["thoughtsTokenCount"]);
	c != null && M(t, ["thoughtsTokenCount"], c);
	let l = N(e, ["toolUsePromptTokenCount"]);
	l != null && M(t, ["toolUsePromptTokenCount"], l);
	let u = N(e, ["toolUsePromptTokensDetails"]);
	if (u != null) {
		let e = u;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["toolUsePromptTokensDetails"], e);
	}
	let d = N(e, ["totalTokenCount"]);
	d != null && M(t, ["totalTokenCount"], d);
	let f = N(e, ["trafficType"]);
	return f != null && M(t, ["trafficType"], f), t;
}
function c3(e) {
	let t = {}, n = N(e, ["type"]);
	n != null && M(t, ["voiceActivityType"], n);
	let r = N(e, ["audioOffset"]);
	return r != null && M(t, ["audioOffset"], r), t;
}
function l3(e) {
	let t = {}, n = N(e, ["replicatedVoiceConfig"]);
	n != null && M(t, ["replicatedVoiceConfig"], T4(n));
	let r = N(e, ["prebuiltVoiceConfig"]);
	r != null && M(t, ["prebuiltVoiceConfig"], r);
	let i = N(e, ["voice"]);
	return i != null && M(t, ["voice"], i), t;
}
function u3(e, t) {
	let n = {}, r = N(e, ["apiKey"]);
	if (r != null && M(n, ["apiKey"], r), N(e, ["apiKeyConfig"]) !== void 0) throw Error("apiKeyConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["authType"]) !== void 0) throw Error("authType parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["googleServiceAccountConfig"]) !== void 0) throw Error("googleServiceAccountConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["httpBasicAuthConfig"]) !== void 0) throw Error("httpBasicAuthConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["oauthConfig"]) !== void 0) throw Error("oauthConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["oidcConfig"]) !== void 0) throw Error("oidcConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return n;
}
function d3(e, t) {
	let n = {}, r = N(e, ["content"]);
	r != null && M(n, ["content"], r);
	let i = N(e, ["citationMetadata"]);
	i != null && M(n, ["citationMetadata"], f3(i));
	let a = N(e, ["finishMessage"]);
	a != null && M(n, ["finishMessage"], a);
	let o = N(e, ["tokenCount"]);
	o != null && M(n, ["tokenCount"], o);
	let s = N(e, ["finishReason"]);
	s != null && M(n, ["finishReason"], s);
	let c = N(e, ["groundingMetadata"]);
	c != null && M(n, ["groundingMetadata"], c);
	let l = N(e, ["avgLogprobs"]);
	l != null && M(n, ["avgLogprobs"], l);
	let u = N(e, ["index"]);
	u != null && M(n, ["index"], u);
	let d = N(e, ["logprobsResult"]);
	d != null && M(n, ["logprobsResult"], d);
	let f = N(e, ["safetyRatings"]);
	if (f != null) {
		let e = f;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["safetyRatings"], e);
	}
	let p = N(e, ["urlContextMetadata"]);
	p != null && M(n, ["urlContextMetadata"], p);
	let m = N(e, ["continuationToken"]);
	return m != null && M(n, ["continuationToken"], m), n;
}
function f3(e, t) {
	let n = {}, r = N(e, ["citationSources"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["citations"], e);
	}
	return n;
}
function p3(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["contents"]);
	if (a != null) {
		let e = I(a);
		Array.isArray(e) && (e = e.map((e) => v3(e))), M(r, ["contents"], e);
	}
	return r;
}
function m3(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["tokensInfo"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["tokensInfo"], e);
	}
	return n;
}
function h3(e, t) {
	let n = {}, r = N(e, ["values"]);
	r != null && M(n, ["values"], r);
	let i = N(e, ["statistics"]);
	return i != null && M(n, ["statistics"], g3(i)), n;
}
function g3(e, t) {
	let n = {}, r = N(e, ["truncated"]);
	r != null && M(n, ["truncated"], r);
	let i = N(e, ["token_count"]);
	i != null && M(n, ["tokenCount"], i);
	let a = N(e, ["tokensDetails"]);
	if (a != null) {
		let e = a;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["tokensDetails"], e);
	}
	return n;
}
function _3(e, t) {
	let n = {}, r = N(e, ["parts"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => wb(e))), M(n, ["parts"], e);
	}
	let i = N(e, ["role"]);
	return i != null && M(n, ["role"], i), n;
}
function v3(e, t) {
	let n = {}, r = N(e, ["parts"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => Tb(e))), M(n, ["parts"], e);
	}
	let i = N(e, ["role"]);
	return i != null && M(n, ["role"], i), n;
}
function y3(e, t) {
	let n = {}, r = N(e, ["controlType"]);
	r != null && M(n, ["controlType"], r);
	let i = N(e, ["enableControlImageComputation"]);
	return i != null && M(n, ["computeControl"], i), n;
}
function b3(e, t) {
	let n = {};
	if (N(e, ["systemInstruction"]) !== void 0) throw Error("systemInstruction parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["tools"]) !== void 0) throw Error("tools parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["generationConfig"]) !== void 0) throw Error("generationConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return n;
}
function x3(e, t, n) {
	let r = {}, i = N(e, ["systemInstruction"]);
	t !== void 0 && i != null && M(t, ["systemInstruction"], v3(F(i)));
	let a = N(e, ["tools"]);
	if (t !== void 0 && a != null) {
		let e = a;
		Array.isArray(e) && (e = e.map((e) => _8(e))), M(t, ["tools"], e);
	}
	let o = N(e, ["generationConfig"]);
	return t !== void 0 && o != null && M(t, ["generationConfig"], ib(o)), r;
}
function S3(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["contents"]);
	if (a != null) {
		let e = I(a);
		Array.isArray(e) && (e = e.map((e) => _3(e))), M(r, ["contents"], e);
	}
	let o = N(t, ["config"]);
	return o != null && b3(o), r;
}
function C3(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["contents"]);
	if (a != null) {
		let e = I(a);
		Array.isArray(e) && (e = e.map((e) => v3(e))), M(r, ["contents"], e);
	}
	let o = N(t, ["config"]);
	return o != null && x3(o, r), r;
}
function w3(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["totalTokens"]);
	i != null && M(n, ["totalTokens"], i);
	let a = N(e, ["cachedContentTokenCount"]);
	return a != null && M(n, ["cachedContentTokenCount"], a), n;
}
function T3(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["totalTokens"]);
	return i != null && M(n, ["totalTokens"], i), n;
}
function E3(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	return i != null && M(r, ["_url", "name"], P(e, i)), r;
}
function e6(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	return i != null && M(r, ["_url", "name"], P(e, i)), r;
}
function t6(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	return r != null && M(n, ["sdkHttpResponse"], r), n;
}
function n6(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	return r != null && M(n, ["sdkHttpResponse"], r), n;
}
function r6(e, t, n) {
	let r = {}, i = N(e, ["outputGcsUri"]);
	t !== void 0 && i != null && M(t, ["parameters", "storageUri"], i);
	let a = N(e, ["negativePrompt"]);
	t !== void 0 && a != null && M(t, ["parameters", "negativePrompt"], a);
	let o = N(e, ["numberOfImages"]);
	t !== void 0 && o != null && M(t, ["parameters", "sampleCount"], o);
	let s = N(e, ["aspectRatio"]);
	t !== void 0 && s != null && M(t, ["parameters", "aspectRatio"], s);
	let c = N(e, ["guidanceScale"]);
	t !== void 0 && c != null && M(t, ["parameters", "guidanceScale"], c);
	let l = N(e, ["seed"]);
	t !== void 0 && l != null && M(t, ["parameters", "seed"], l);
	let u = N(e, ["safetyFilterLevel"]);
	t !== void 0 && u != null && M(t, ["parameters", "safetySetting"], u);
	let d = N(e, ["personGeneration"]);
	t !== void 0 && d != null && M(t, ["parameters", "personGeneration"], d);
	let f = N(e, ["includeSafetyAttributes"]);
	t !== void 0 && f != null && M(t, ["parameters", "includeSafetyAttributes"], f);
	let p = N(e, ["includeRaiReason"]);
	t !== void 0 && p != null && M(t, ["parameters", "includeRaiReason"], p);
	let m = N(e, ["language"]);
	t !== void 0 && m != null && M(t, ["parameters", "language"], m);
	let h = N(e, ["outputMimeType"]);
	t !== void 0 && h != null && M(t, [
		"parameters",
		"outputOptions",
		"mimeType"
	], h);
	let g = N(e, ["outputCompressionQuality"]);
	t !== void 0 && g != null && M(t, [
		"parameters",
		"outputOptions",
		"compressionQuality"
	], g);
	let _ = N(e, ["addWatermark"]);
	t !== void 0 && _ != null && M(t, ["parameters", "addWatermark"], _);
	let v = N(e, ["labels"]);
	t !== void 0 && v != null && M(t, ["labels"], v);
	let y = N(e, ["editMode"]);
	t !== void 0 && y != null && M(t, ["parameters", "editMode"], y);
	let b = N(e, ["baseSteps"]);
	return t !== void 0 && b != null && M(t, [
		"parameters",
		"editConfig",
		"baseSteps"
	], b), r;
}
function i6(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["prompt"]);
	a != null && M(r, ["instances[0]", "prompt"], a);
	let o = N(t, ["referenceImages"]);
	if (o != null) {
		let e = o;
		Array.isArray(e) && (e = e.map((e) => r8(e))), M(r, ["instances[0]", "referenceImages"], e);
	}
	let s = N(t, ["config"]);
	return s != null && r6(s, r), r;
}
function a6(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["predictions"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => nb(e))), M(n, ["generatedImages"], e);
	}
	return n;
}
function o6(e, t, n) {
	let r = {}, i = N(e, ["taskType"]);
	t !== void 0 && i != null && M(t, ["requests[]", "taskType"], i);
	let a = N(e, ["title"]);
	t !== void 0 && a != null && M(t, ["requests[]", "title"], a);
	let o = N(e, ["outputDimensionality"]);
	if (t !== void 0 && o != null && M(t, ["requests[]", "outputDimensionality"], o), N(e, ["mimeType"]) !== void 0) throw Error("mimeType parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["autoTruncate"]) !== void 0) throw Error("autoTruncate parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["documentOcr"]) !== void 0) throw Error("documentOcr parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["audioTrackExtraction"]) !== void 0) throw Error("audioTrackExtraction parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return r;
}
function s6(e, t, n) {
	let r = {}, i = N(n, ["embeddingApiType"]);
	if (i === void 0 && (i = "PREDICT"), i === "PREDICT") {
		let n = N(e, ["taskType"]);
		t !== void 0 && n != null && M(t, ["instances[]", "task_type"], n);
	} else if (i === "EMBED_CONTENT") {
		let n = N(e, ["taskType"]);
		t !== void 0 && n != null && M(t, ["embedContentConfig", "taskType"], n);
	} else if (i === "BATCH_EMBED_CONTENTS") {
		let n = N(e, ["taskType"]);
		t !== void 0 && n != null && M(t, [
			"requests[]",
			"embedContentConfig",
			"taskType"
		], n);
	}
	let a = N(n, ["embeddingApiType"]);
	if (a === void 0 && (a = "PREDICT"), a === "PREDICT") {
		let n = N(e, ["title"]);
		t !== void 0 && n != null && M(t, ["instances[]", "title"], n);
	} else if (a === "EMBED_CONTENT") {
		let n = N(e, ["title"]);
		t !== void 0 && n != null && M(t, ["embedContentConfig", "title"], n);
	} else if (a === "BATCH_EMBED_CONTENTS") {
		let n = N(e, ["title"]);
		t !== void 0 && n != null && M(t, [
			"requests[]",
			"embedContentConfig",
			"title"
		], n);
	}
	let o = N(n, ["embeddingApiType"]);
	if (o === void 0 && (o = "PREDICT"), o === "PREDICT") {
		let n = N(e, ["outputDimensionality"]);
		t !== void 0 && n != null && M(t, ["parameters", "outputDimensionality"], n);
	} else if (o === "EMBED_CONTENT") {
		let n = N(e, ["outputDimensionality"]);
		t !== void 0 && n != null && M(t, ["embedContentConfig", "outputDimensionality"], n);
	} else if (o === "BATCH_EMBED_CONTENTS") {
		let n = N(e, ["outputDimensionality"]);
		t !== void 0 && n != null && M(t, [
			"requests[]",
			"embedContentConfig",
			"outputDimensionality"
		], n);
	}
	let s = N(n, ["embeddingApiType"]);
	if (s === void 0 && (s = "PREDICT"), s === "PREDICT") {
		let n = N(e, ["mimeType"]);
		t !== void 0 && n != null && M(t, ["instances[]", "mimeType"], n);
	}
	let c = N(n, ["embeddingApiType"]);
	if (c === void 0 && (c = "PREDICT"), c === "PREDICT") {
		let n = N(e, ["autoTruncate"]);
		t !== void 0 && n != null && M(t, ["parameters", "autoTruncate"], n);
	} else if (c === "EMBED_CONTENT") {
		let n = N(e, ["autoTruncate"]);
		t !== void 0 && n != null && M(t, ["embedContentConfig", "autoTruncate"], n);
	} else if (c === "BATCH_EMBED_CONTENTS") {
		let n = N(e, ["autoTruncate"]);
		t !== void 0 && n != null && M(t, [
			"requests[]",
			"embedContentConfig",
			"autoTruncate"
		], n);
	}
	let l = N(n, ["embeddingApiType"]);
	if (l === void 0 && (l = "PREDICT"), l === "EMBED_CONTENT") {
		let n = N(e, ["documentOcr"]);
		t !== void 0 && n != null && M(t, ["embedContentConfig", "documentOcr"], n);
	} else if (l === "BATCH_EMBED_CONTENTS") {
		let n = N(e, ["documentOcr"]);
		t !== void 0 && n != null && M(t, [
			"requests[]",
			"embedContentConfig",
			"documentOcr"
		], n);
	}
	let u = N(n, ["embeddingApiType"]);
	if (u === void 0 && (u = "PREDICT"), u === "EMBED_CONTENT") {
		let n = N(e, ["audioTrackExtraction"]);
		t !== void 0 && n != null && M(t, ["embedContentConfig", "audioTrackExtraction"], n);
	} else if (u === "BATCH_EMBED_CONTENTS") {
		let n = N(e, ["audioTrackExtraction"]);
		t !== void 0 && n != null && M(t, [
			"requests[]",
			"embedContentConfig",
			"audioTrackExtraction"
		], n);
	}
	return r;
}
function c6(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["contents"]);
	if (a != null) {
		let t = vo(e, a);
		Array.isArray(t) && (t = t.map((e) => e)), M(r, ["requests[]", "content"], t);
	}
	let o = N(t, ["content"]);
	if (o != null && _3(F(o)), N(t, ["batchContents"]) !== void 0) throw Error("batchContents parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let s = N(t, ["config"]);
	s != null && o6(s, r);
	let c = N(t, ["model"]);
	return c !== void 0 && M(r, ["requests[]", "model"], P(e, c)), r;
}
function l6(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(n, ["embeddingApiType"]);
	if (a === void 0 && (a = "PREDICT"), a === "PREDICT") {
		let n = N(t, ["contents"]);
		if (n != null) {
			let t = vo(e, n);
			Array.isArray(t) && (t = t.map((e) => e)), M(r, ["instances[]", "content"], t);
		}
	}
	let o = N(n, ["embeddingApiType"]);
	if (o === void 0 && (o = "PREDICT"), o === "EMBED_CONTENT") {
		let e = N(t, ["content"]);
		e != null && M(r, ["content"], v3(F(e)));
	}
	let s = N(n, ["embeddingApiType"]);
	if (s === void 0 && (s = "PREDICT"), s === "BATCH_EMBED_CONTENTS") {
		let e = N(t, ["batchContents"]);
		if (e != null) {
			let t = I(e);
			Array.isArray(t) && (t = t.map((e) => v3(e))), M(r, ["requests[]", "content"], t);
		}
	}
	let c = N(t, ["config"]);
	return c != null && s6(c, r, n), r;
}
function u6(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["embeddings"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["embeddings"], e);
	}
	let a = N(e, ["metadata"]);
	a != null && M(n, ["metadata"], a);
	let o = N(e, ["usageMetadata"]);
	return o != null && M(n, ["usageMetadata"], o), n;
}
function d6(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["predictions[]", "embeddings"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => h3(e))), M(n, ["embeddings"], e);
	}
	let a = N(e, ["metadata"]);
	a != null && M(n, ["metadata"], a);
	let o = N(e, ["truncated"]);
	o != null && M(n, ["truncated"], o);
	let s = N(e, ["usageMetadata"]);
	if (s != null && M(n, ["usageMetadata"], ex(s)), t && N(t, ["embeddingApiType"]) === "EMBED_CONTENT") {
		let t = N(e, ["embedding"]), r = N(e, ["usageMetadata"]), i = N(e, ["truncated"]);
		if (t) {
			let e = {};
			r && r.promptTokenCount && (e.tokenCount = r.promptTokenCount), r && r.promptTokensDetails && (e.tokensDetails = r.promptTokensDetails), i && (e.truncated = i), t.statistics = e, M(n, ["embeddings"], [t]);
		}
	} else if (t && N(t, ["embeddingApiType"]) === "BATCH_EMBED_CONTENTS") {
		let t = N(e, ["embeddings"]);
		Array.isArray(t) && M(n, ["embeddings"], t.map((e) => h3(e)));
	}
	return n;
}
function f6(e, t) {
	let n = {}, r = N(e, ["endpoint"]);
	r != null && M(n, ["name"], r);
	let i = N(e, ["deployedModelId"]);
	return i != null && M(n, ["deployedModelId"], i), n;
}
function p6(e, t) {
	let n = {}, r = N(e, ["args"]);
	r != null && M(n, ["args"], r);
	let i = N(e, ["id"]);
	i != null && M(n, ["id"], i);
	let a = N(e, ["name"]);
	if (a != null && M(n, ["name"], a), N(e, ["partialArgs"]) !== void 0) throw Error("partialArgs parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["willContinue"]) !== void 0) throw Error("willContinue parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return n;
}
function m6(e, t) {
	let n = {}, r = N(e, ["allowedFunctionNames"]);
	r != null && M(n, ["allowedFunctionNames"], r);
	let i = N(e, ["mode"]);
	if (i != null && M(n, ["mode"], i), N(e, ["streamFunctionCallArguments"]) !== void 0) throw Error("streamFunctionCallArguments parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return n;
}
function h6(e, t, n, r) {
	let i = {}, a = N(t, ["serviceTier"]);
	n !== void 0 && a != null && M(n, ["serviceTier"], a);
	let o = N(t, ["systemInstruction"]);
	n !== void 0 && o != null && M(n, ["systemInstruction"], _3(F(o)));
	let s = N(t, ["temperature"]);
	s != null && M(i, ["temperature"], s);
	let c = N(t, ["topP"]);
	c != null && M(i, ["topP"], c);
	let l = N(t, ["topK"]);
	l != null && M(i, ["topK"], l);
	let u = N(t, ["candidateCount"]);
	u != null && M(i, ["candidateCount"], u);
	let d = N(t, ["maxOutputTokens"]);
	d != null && M(i, ["maxOutputTokens"], d);
	let f = N(t, ["stopSequences"]);
	f != null && M(i, ["stopSequences"], f);
	let p = N(t, ["responseLogprobs"]);
	p != null && M(i, ["responseLogprobs"], p);
	let m = N(t, ["logprobs"]);
	m != null && M(i, ["logprobs"], m);
	let h = N(t, ["presencePenalty"]);
	h != null && M(i, ["presencePenalty"], h);
	let g = N(t, ["frequencyPenalty"]);
	g != null && M(i, ["frequencyPenalty"], g);
	let _ = N(t, ["seed"]);
	_ != null && M(i, ["seed"], _);
	let v = N(t, ["responseMimeType"]);
	v != null && M(i, ["responseMimeType"], v);
	let y = N(t, ["responseSchema"]);
	y != null && M(i, ["responseSchema"], xo(y));
	let b = N(t, ["responseJsonSchema"]);
	if (b != null && M(i, ["responseJsonSchema"], So(b)), N(t, ["routingConfig"]) !== void 0) throw Error("routingConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(t, ["modelSelectionConfig"]) !== void 0) throw Error("modelSelectionConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let x = N(t, ["safetySettings"]);
	if (n !== void 0 && x != null) {
		let e = x;
		Array.isArray(e) && (e = e.map((e) => o8(e))), M(n, ["safetySettings"], e);
	}
	let S = N(t, ["tools"]);
	if (n !== void 0 && S != null) {
		let e = Eo(S);
		Array.isArray(e) && (e = e.map((e) => g8(To(e)))), M(n, ["tools"], e);
	}
	let C = N(t, ["toolConfig"]);
	n !== void 0 && C != null && M(n, ["toolConfig"], m8(C));
	let w = N(t, ["labels"]);
	n !== void 0 && w != null && M(n, ["labels"], w);
	let T = N(t, ["cachedContent"]);
	n !== void 0 && T != null && M(n, ["cachedContent"], ts(e, T));
	let E = N(t, ["responseModalities"]);
	E != null && M(i, ["responseModalities"], E);
	let D = N(t, ["mediaResolution"]);
	D != null && M(i, ["mediaResolution"], D);
	let ee = N(t, ["speechConfig"]);
	if (ee != null && M(i, ["speechConfig"], Co(ee)), N(t, ["audioTimestamp"]) !== void 0) throw Error("audioTimestamp parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let te = N(t, ["thinkingConfig"]);
	te != null && M(i, ["thinkingConfig"], te);
	let O = N(t, ["audioTranscriptionConfig"]);
	O != null && M(i, ["audioTranscriptionConfig"], O);
	let k = N(t, ["imageConfig"]);
	k != null && M(i, ["imageConfig"], lb(k));
	let A = N(t, ["enableEnhancedCivicAnswers"]);
	if (A != null && M(i, ["enableEnhancedCivicAnswers"], A), N(t, ["modelArmorConfig"]) !== void 0) throw Error("modelArmorConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let ne = N(t, ["continuationToken"]);
	if (n !== void 0 && ne != null && M(n, ["continuationToken"], ne), N(t, ["generationOutputConfig"]) !== void 0) throw Error("generationOutputConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let re = N(t, ["store"]);
	return n !== void 0 && re != null && M(n, ["store"], re), i;
}
function g6(e, t, n, r) {
	let i = {}, a = N(t, ["serviceTier"]);
	n !== void 0 && a != null && M(n, ["serviceTier"], a);
	let o = N(t, ["systemInstruction"]);
	n !== void 0 && o != null && M(n, ["systemInstruction"], v3(F(o)));
	let s = N(t, ["temperature"]);
	s != null && M(i, ["temperature"], s);
	let c = N(t, ["topP"]);
	c != null && M(i, ["topP"], c);
	let l = N(t, ["topK"]);
	l != null && M(i, ["topK"], l);
	let u = N(t, ["candidateCount"]);
	u != null && M(i, ["candidateCount"], u);
	let d = N(t, ["maxOutputTokens"]);
	d != null && M(i, ["maxOutputTokens"], d);
	let f = N(t, ["stopSequences"]);
	f != null && M(i, ["stopSequences"], f);
	let p = N(t, ["responseLogprobs"]);
	p != null && M(i, ["responseLogprobs"], p);
	let m = N(t, ["logprobs"]);
	m != null && M(i, ["logprobs"], m);
	let h = N(t, ["presencePenalty"]);
	h != null && M(i, ["presencePenalty"], h);
	let g = N(t, ["frequencyPenalty"]);
	g != null && M(i, ["frequencyPenalty"], g);
	let _ = N(t, ["seed"]);
	_ != null && M(i, ["seed"], _);
	let v = N(t, ["responseMimeType"]);
	v != null && M(i, ["responseMimeType"], v);
	let y = N(t, ["responseSchema"]);
	y != null && M(i, ["responseSchema"], xo(y));
	let b = N(t, ["responseJsonSchema"]);
	b != null && M(i, ["responseJsonSchema"], So(b));
	let x = N(t, ["routingConfig"]);
	x != null && M(i, ["routingConfig"], x);
	let S = N(t, ["modelSelectionConfig"]);
	S != null && M(i, ["modelConfig"], S);
	let C = N(t, ["safetySettings"]);
	if (n !== void 0 && C != null) {
		let e = C;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["safetySettings"], e);
	}
	let w = N(t, ["tools"]);
	if (n !== void 0 && w != null) {
		let e = Eo(w);
		Array.isArray(e) && (e = e.map((e) => _8(To(e)))), M(n, ["tools"], e);
	}
	let T = N(t, ["toolConfig"]);
	n !== void 0 && T != null && M(n, ["toolConfig"], T);
	let E = N(t, ["labels"]);
	n !== void 0 && E != null && M(n, ["labels"], E);
	let D = N(t, ["cachedContent"]);
	n !== void 0 && D != null && M(n, ["cachedContent"], ts(e, D));
	let ee = N(t, ["responseModalities"]);
	ee != null && M(i, ["responseModalities"], ee);
	let te = N(t, ["mediaResolution"]);
	te != null && M(i, ["mediaResolution"], te);
	let O = N(t, ["speechConfig"]);
	O != null && M(i, ["speechConfig"], f8(Co(O)));
	let k = N(t, ["audioTimestamp"]);
	k != null && M(i, ["audioTimestamp"], k);
	let A = N(t, ["thinkingConfig"]);
	A != null && M(i, ["thinkingConfig"], A);
	let ne = N(t, ["audioTranscriptionConfig"]);
	ne != null && M(i, ["audioTranscriptionConfig"], ne);
	let re = N(t, ["imageConfig"]);
	if (re != null && M(i, ["imageConfig"], ub(re)), N(t, ["enableEnhancedCivicAnswers"]) !== void 0) throw Error("enableEnhancedCivicAnswers parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	let ie = N(t, ["modelArmorConfig"]);
	n !== void 0 && ie != null && M(n, ["modelArmorConfig"], ie);
	let ae = N(t, ["continuationToken"]);
	n !== void 0 && ae != null && M(n, ["continuationToken"], ae);
	let oe = N(t, ["generationOutputConfig"]);
	if (n !== void 0 && oe != null && M(n, ["outputConfig"], oe), N(t, ["store"]) !== void 0) throw Error("store parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return i;
}
function _6(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["contents"]);
	if (a != null) {
		let e = I(a);
		Array.isArray(e) && (e = e.map((e) => _3(e))), M(r, ["contents"], e);
	}
	let o = N(t, ["config"]);
	return o != null && M(r, ["generationConfig"], h6(e, o, r)), r;
}
function v6(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["contents"]);
	if (a != null) {
		let e = I(a);
		Array.isArray(e) && (e = e.map((e) => v3(e))), M(r, ["contents"], e);
	}
	let o = N(t, ["config"]);
	return o != null && M(r, ["generationConfig"], g6(e, o, r)), r;
}
function y6(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["candidates"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => d3(e))), M(n, ["candidates"], e);
	}
	let a = N(e, ["modelVersion"]);
	a != null && M(n, ["modelVersion"], a);
	let o = N(e, ["promptFeedback"]);
	o != null && M(n, ["promptFeedback"], o);
	let s = N(e, ["responseId"]);
	s != null && M(n, ["responseId"], s);
	let c = N(e, ["usageMetadata"]);
	c != null && M(n, ["usageMetadata"], c);
	let l = N(e, ["modelStatus"]);
	return l != null && M(n, ["modelStatus"], l), n;
}
function b6(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["candidates"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["candidates"], e);
	}
	let a = N(e, ["createTime"]);
	a != null && M(n, ["createTime"], a);
	let o = N(e, ["modelVersion"]);
	o != null && M(n, ["modelVersion"], o);
	let s = N(e, ["promptFeedback"]);
	s != null && M(n, ["promptFeedback"], s);
	let c = N(e, ["responseId"]);
	c != null && M(n, ["responseId"], c);
	let l = N(e, ["usageMetadata"]);
	return l != null && M(n, ["usageMetadata"], l), n;
}
function x6(e, t, n) {
	let r = {}, i = N(e, ["outputGcsUri"]);
	t !== void 0 && i != null && M(t, ["parameters", "storageUri"], i);
	let a = N(e, ["negativePrompt"]);
	t !== void 0 && a != null && M(t, ["parameters", "negativePrompt"], a);
	let o = N(e, ["numberOfImages"]);
	t !== void 0 && o != null && M(t, ["parameters", "sampleCount"], o);
	let s = N(e, ["aspectRatio"]);
	t !== void 0 && s != null && M(t, ["parameters", "aspectRatio"], s);
	let c = N(e, ["guidanceScale"]);
	t !== void 0 && c != null && M(t, ["parameters", "guidanceScale"], c);
	let l = N(e, ["seed"]);
	t !== void 0 && l != null && M(t, ["parameters", "seed"], l);
	let u = N(e, ["safetyFilterLevel"]);
	t !== void 0 && u != null && M(t, ["parameters", "safetySetting"], u);
	let d = N(e, ["personGeneration"]);
	t !== void 0 && d != null && M(t, ["parameters", "personGeneration"], d);
	let f = N(e, ["includeSafetyAttributes"]);
	t !== void 0 && f != null && M(t, ["parameters", "includeSafetyAttributes"], f);
	let p = N(e, ["includeRaiReason"]);
	t !== void 0 && p != null && M(t, ["parameters", "includeRaiReason"], p);
	let m = N(e, ["language"]);
	t !== void 0 && m != null && M(t, ["parameters", "language"], m);
	let h = N(e, ["outputMimeType"]);
	t !== void 0 && h != null && M(t, [
		"parameters",
		"outputOptions",
		"mimeType"
	], h);
	let g = N(e, ["outputCompressionQuality"]);
	t !== void 0 && g != null && M(t, [
		"parameters",
		"outputOptions",
		"compressionQuality"
	], g);
	let _ = N(e, ["addWatermark"]);
	t !== void 0 && _ != null && M(t, ["parameters", "addWatermark"], _);
	let v = N(e, ["labels"]);
	t !== void 0 && v != null && M(t, ["labels"], v);
	let y = N(e, ["imageSize"]);
	t !== void 0 && y != null && M(t, ["parameters", "sampleImageSize"], y);
	let b = N(e, ["enhancePrompt"]);
	return t !== void 0 && b != null && M(t, ["parameters", "enhancePrompt"], b), r;
}
function S6(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["prompt"]);
	a != null && M(r, ["instances[0]", "prompt"], a);
	let o = N(t, ["config"]);
	return o != null && x6(o, r), r;
}
function C6(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["predictions"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => nb(e))), M(n, ["generatedImages"], e);
	}
	let a = N(e, ["positivePromptSafetyAttributes"]);
	return a != null && M(n, ["positivePromptSafetyAttributes"], a8(a)), n;
}
function w6(e, t, n) {
	let r = {}, i = N(e, ["numberOfVideos"]);
	t !== void 0 && i != null && M(t, ["parameters", "sampleCount"], i);
	let a = N(e, ["outputGcsUri"]);
	t !== void 0 && a != null && M(t, ["parameters", "storageUri"], a);
	let o = N(e, ["fps"]);
	t !== void 0 && o != null && M(t, ["parameters", "fps"], o);
	let s = N(e, ["durationSeconds"]);
	t !== void 0 && s != null && M(t, ["parameters", "durationSeconds"], s);
	let c = N(e, ["seed"]);
	t !== void 0 && c != null && M(t, ["parameters", "seed"], c);
	let l = N(e, ["aspectRatio"]);
	t !== void 0 && l != null && M(t, ["parameters", "aspectRatio"], l);
	let u = N(e, ["resolution"]);
	t !== void 0 && u != null && M(t, ["parameters", "resolution"], u);
	let d = N(e, ["personGeneration"]);
	t !== void 0 && d != null && M(t, ["parameters", "personGeneration"], d);
	let f = N(e, ["pubsubTopic"]);
	t !== void 0 && f != null && M(t, ["parameters", "pubsubTopic"], f);
	let p = N(e, ["negativePrompt"]);
	t !== void 0 && p != null && M(t, ["parameters", "negativePrompt"], p);
	let m = N(e, ["enhancePrompt"]);
	t !== void 0 && m != null && M(t, ["parameters", "enhancePrompt"], m);
	let h = N(e, ["generateAudio"]);
	t !== void 0 && h != null && M(t, ["parameters", "generateAudio"], h);
	let g = N(e, ["lastFrame"]);
	t !== void 0 && g != null && M(t, ["instances[0]", "lastFrame"], fb(g));
	let _ = N(e, ["referenceImages"]);
	if (t !== void 0 && _ != null) {
		let e = _;
		Array.isArray(e) && (e = e.map((e) => rx(e))), M(t, ["instances[0]", "referenceImages"], e);
	}
	let v = N(e, ["mask"]);
	t !== void 0 && v != null && M(t, ["instances[0]", "mask"], nx(v));
	let y = N(e, ["compressionQuality"]);
	t !== void 0 && y != null && M(t, ["parameters", "compressionQuality"], y);
	let b = N(e, ["labels"]);
	if (t !== void 0 && b != null && M(t, ["labels"], b), N(e, ["webhookConfig"]) !== void 0) throw Error("webhookConfig parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	let x = N(e, ["resizeMode"]);
	return t !== void 0 && x != null && M(t, ["parameters", "resizeMode"], x), r;
}
function T6(e, t) {
	let n = {}, r = N(e, ["name"]);
	r != null && M(n, ["name"], r);
	let i = N(e, ["metadata"]);
	i != null && M(n, ["metadata"], i);
	let a = N(e, ["done"]);
	a != null && M(n, ["done"], a);
	let o = N(e, ["error"]);
	o != null && M(n, ["error"], o);
	let s = N(e, ["response"]);
	return s != null && M(n, ["response"], eb(s)), n;
}
function E6(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["prompt"]);
	a != null && M(r, ["instances[0]", "prompt"], a);
	let o = N(t, ["image"]);
	o != null && M(r, ["instances[0]", "image"], fb(o));
	let s = N(t, ["video"]);
	s != null && M(r, ["instances[0]", "video"], ix(s));
	let c = N(t, ["source"]);
	c != null && tb(c, r);
	let l = N(t, ["config"]);
	return l != null && w6(l, r), r;
}
function eb(e, t) {
	let n = {}, r = N(e, ["videos"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => function(e, t) {
			let n = {}, r = N(e, ["_self"]);
			return r != null && M(n, ["video"], tx(r)), n;
		}(e))), M(n, ["generatedVideos"], e);
	}
	let i = N(e, ["raiMediaFilteredCount"]);
	i != null && M(n, ["raiMediaFilteredCount"], i);
	let a = N(e, ["raiMediaFilteredReasons"]);
	return a != null && M(n, ["raiMediaFilteredReasons"], a), n;
}
function tb(e, t, n) {
	let r = {}, i = N(e, ["prompt"]);
	t !== void 0 && i != null && M(t, ["instances[0]", "prompt"], i);
	let a = N(e, ["image"]);
	t !== void 0 && a != null && M(t, ["instances[0]", "image"], fb(a));
	let o = N(e, ["video"]);
	return t !== void 0 && o != null && M(t, ["instances[0]", "video"], ix(o)), r;
}
function nb(e, t) {
	let n = {}, r = N(e, ["_self"]);
	r != null && M(n, ["image"], db(r));
	let i = N(e, ["raiFilteredReason"]);
	i != null && M(n, ["raiFilteredReason"], i);
	let a = N(e, ["_self"]);
	a != null && M(n, ["safetyAttributes"], a8(a));
	let o = N(e, ["prompt"]);
	return o != null && M(n, ["enhancedPrompt"], o), n;
}
function rb(e, t) {
	let n = {}, r = N(e, ["_self"]);
	r != null && M(n, ["mask"], db(r));
	let i = N(e, ["labels"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["labels"], e);
	}
	return n;
}
function ib(e, t) {
	let n = {}, r = N(e, ["modelSelectionConfig"]);
	r != null && M(n, ["modelConfig"], r);
	let i = N(e, ["responseJsonSchema"]);
	i != null && M(n, ["responseJsonSchema"], So(i));
	let a = N(e, ["audioTranscriptionConfig"]);
	a != null && M(n, ["audioTranscriptionConfig"], a);
	let o = N(e, ["audioTimestamp"]);
	o != null && M(n, ["audioTimestamp"], o);
	let s = N(e, ["candidateCount"]);
	s != null && M(n, ["candidateCount"], s);
	let c = N(e, ["enableAffectiveDialog"]);
	c != null && M(n, ["enableAffectiveDialog"], c);
	let l = N(e, ["frequencyPenalty"]);
	l != null && M(n, ["frequencyPenalty"], l);
	let u = N(e, ["logprobs"]);
	u != null && M(n, ["logprobs"], u);
	let d = N(e, ["maxOutputTokens"]);
	d != null && M(n, ["maxOutputTokens"], d);
	let f = N(e, ["mediaResolution"]);
	f != null && M(n, ["mediaResolution"], f);
	let p = N(e, ["presencePenalty"]);
	p != null && M(n, ["presencePenalty"], p);
	let m = N(e, ["responseFormat"]);
	if (m != null) {
		let e = m;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["responseFormat"], e);
	}
	let h = N(e, ["responseLogprobs"]);
	h != null && M(n, ["responseLogprobs"], h);
	let g = N(e, ["responseMimeType"]);
	g != null && M(n, ["responseMimeType"], g);
	let _ = N(e, ["responseModalities"]);
	_ != null && M(n, ["responseModalities"], _);
	let v = N(e, ["responseSchema"]);
	v != null && M(n, ["responseSchema"], v);
	let y = N(e, ["routingConfig"]);
	y != null && M(n, ["routingConfig"], y);
	let b = N(e, ["seed"]);
	b != null && M(n, ["seed"], b);
	let x = N(e, ["speechConfig"]);
	x != null && M(n, ["speechConfig"], f8(x));
	let S = N(e, ["stopSequences"]);
	S != null && M(n, ["stopSequences"], S);
	let C = N(e, ["temperature"]);
	C != null && M(n, ["temperature"], C);
	let w = N(e, ["thinkingConfig"]);
	w != null && M(n, ["thinkingConfig"], w);
	let T = N(e, ["topK"]);
	T != null && M(n, ["topK"], T);
	let E = N(e, ["topP"]);
	if (E != null && M(n, ["topP"], E), N(e, ["enableEnhancedCivicAnswers"]) !== void 0) throw Error("enableEnhancedCivicAnswers parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	let D = N(e, ["translationConfig"]);
	return D != null && M(n, ["translationConfig"], D), n;
}
function ab(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	return i != null && M(r, ["_url", "name"], P(e, i)), r;
}
function ob(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	return i != null && M(r, ["_url", "name"], P(e, i)), r;
}
function sb(e, t) {
	let n = {}, r = N(e, ["authConfig"]);
	r != null && M(n, ["authConfig"], u3(r));
	let i = N(e, ["enableWidget"]);
	if (i != null && M(n, ["enableWidget"], i), N(e, ["groundingTypes"]) !== void 0) throw Error("groundingTypes parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return n;
}
function cb(e, t) {
	let n = {};
	if (N(e, ["blockingConfidence"]) !== void 0) throw Error("blockingConfidence parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["excludeDomains"]) !== void 0) throw Error("excludeDomains parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let r = N(e, ["searchTypes"]);
	r != null && M(n, ["searchTypes"], r);
	let i = N(e, ["timeRangeFilter"]);
	return i != null && M(n, ["timeRangeFilter"], i), n;
}
function lb(e, t) {
	let n = {}, r = N(e, ["aspectRatio"]);
	r != null && M(n, ["aspectRatio"], r);
	let i = N(e, ["imageSize"]);
	if (i != null && M(n, ["imageSize"], i), N(e, ["personGeneration"]) !== void 0) throw Error("personGeneration parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["outputMimeType"]) !== void 0) throw Error("outputMimeType parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["outputCompressionQuality"]) !== void 0) throw Error("outputCompressionQuality parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["imageOutputOptions"]) !== void 0) throw Error("imageOutputOptions parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["prominentPeople"]) !== void 0) throw Error("prominentPeople parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let a = N(e, ["background"]);
	a != null && M(n, ["background"], a);
	let o = N(e, ["task"]);
	return o != null && M(n, ["task"], o), n;
}
function ub(e, t) {
	let n = {}, r = N(e, ["aspectRatio"]);
	r != null && M(n, ["aspectRatio"], r);
	let i = N(e, ["imageSize"]);
	i != null && M(n, ["imageSize"], i);
	let a = N(e, ["personGeneration"]);
	a != null && M(n, ["personGeneration"], a);
	let o = N(e, ["outputMimeType"]);
	o != null && M(n, ["imageOutputOptions", "mimeType"], o);
	let s = N(e, ["outputCompressionQuality"]);
	s != null && M(n, ["imageOutputOptions", "compressionQuality"], s);
	let c = N(e, ["imageOutputOptions"]);
	c != null && M(n, ["imageOutputOptions"], c);
	let l = N(e, ["prominentPeople"]);
	l != null && M(n, ["prominentPeople"], l);
	let u = N(e, ["background"]);
	u != null && M(n, ["background"], u);
	let d = N(e, ["task"]);
	return d != null && M(n, ["task"], d), n;
}
function db(e, t) {
	let n = {}, r = N(e, ["gcsUri"]);
	r != null && M(n, ["gcsUri"], r);
	let i = N(e, ["bytesBase64Encoded"]);
	i != null && M(n, ["imageBytes"], rs(i));
	let a = N(e, ["mimeType"]);
	return a != null && M(n, ["mimeType"], a), n;
}
function fb(e, t) {
	let n = {}, r = N(e, ["gcsUri"]);
	r != null && M(n, ["gcsUri"], r);
	let i = N(e, ["imageBytes"]);
	i != null && M(n, ["bytesBase64Encoded"], rs(i));
	let a = N(e, ["mimeType"]);
	return a != null && M(n, ["mimeType"], a), n;
}
function pb(e, t, n, r) {
	let i = {}, a = N(t, ["pageSize"]);
	n !== void 0 && a != null && M(n, ["_query", "pageSize"], a);
	let o = N(t, ["pageToken"]);
	n !== void 0 && o != null && M(n, ["_query", "pageToken"], o);
	let s = N(t, ["filter"]);
	n !== void 0 && s != null && M(n, ["_query", "filter"], s);
	let c = N(t, ["queryBase"]);
	return n !== void 0 && c != null && M(n, ["_url", "models_url"], as(e, c)), i;
}
function mb(e, t, n, r) {
	let i = {}, a = N(t, ["pageSize"]);
	n !== void 0 && a != null && M(n, ["_query", "pageSize"], a);
	let o = N(t, ["pageToken"]);
	n !== void 0 && o != null && M(n, ["_query", "pageToken"], o);
	let s = N(t, ["filter"]);
	n !== void 0 && s != null && M(n, ["_query", "filter"], s);
	let c = N(t, ["queryBase"]);
	return n !== void 0 && c != null && M(n, ["_url", "models_url"], as(e, c)), i;
}
function hb(e, t, n) {
	let r = {}, i = N(t, ["config"]);
	return i != null && pb(e, i, r), r;
}
function gb(e, t, n) {
	let r = {}, i = N(t, ["config"]);
	return i != null && mb(e, i, r), r;
}
function _b(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["nextPageToken"]);
	i != null && M(n, ["nextPageToken"], i);
	let a = N(e, ["_self"]);
	if (a != null) {
		let e = os(a);
		Array.isArray(e) && (e = e.map((e) => xb(e))), M(n, ["models"], e);
	}
	return n;
}
function vb(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["nextPageToken"]);
	i != null && M(n, ["nextPageToken"], i);
	let a = N(e, ["_self"]);
	if (a != null) {
		let e = os(a);
		Array.isArray(e) && (e = e.map((e) => Sb(e))), M(n, ["models"], e);
	}
	return n;
}
function yb(e, t) {
	let n = {}, r = N(e, ["maskMode"]);
	r != null && M(n, ["maskMode"], r);
	let i = N(e, ["segmentationClasses"]);
	i != null && M(n, ["maskClasses"], i);
	let a = N(e, ["maskDilation"]);
	return a != null && M(n, ["dilation"], a), n;
}
function bb(e, t) {
	let n = {};
	if (N(e, ["name"]) !== void 0) throw Error("name parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	if (N(e, ["streamableHttpTransport"]) !== void 0) throw Error("streamableHttpTransport parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return n;
}
function xb(e, t) {
	let n = {}, r = N(e, ["name"]);
	r != null && M(n, ["name"], r);
	let i = N(e, ["displayName"]);
	i != null && M(n, ["displayName"], i);
	let a = N(e, ["description"]);
	a != null && M(n, ["description"], a);
	let o = N(e, ["version"]);
	o != null && M(n, ["version"], o);
	let s = N(e, ["_self"]);
	s != null && M(n, ["tunedModelInfo"], v8(s));
	let c = N(e, ["inputTokenLimit"]);
	c != null && M(n, ["inputTokenLimit"], c);
	let l = N(e, ["outputTokenLimit"]);
	l != null && M(n, ["outputTokenLimit"], l);
	let u = N(e, ["supportedGenerationMethods"]);
	u != null && M(n, ["supportedActions"], u);
	let d = N(e, ["temperature"]);
	d != null && M(n, ["temperature"], d);
	let f = N(e, ["maxTemperature"]);
	f != null && M(n, ["maxTemperature"], f);
	let p = N(e, ["topP"]);
	p != null && M(n, ["topP"], p);
	let m = N(e, ["topK"]);
	m != null && M(n, ["topK"], m);
	let h = N(e, ["thinking"]);
	return h != null && M(n, ["thinking"], h), n;
}
function Sb(e, t) {
	let n = {}, r = N(e, ["name"]);
	r != null && M(n, ["name"], r);
	let i = N(e, ["displayName"]);
	i != null && M(n, ["displayName"], i);
	let a = N(e, ["description"]);
	a != null && M(n, ["description"], a);
	let o = N(e, ["versionId"]);
	o != null && M(n, ["version"], o);
	let s = N(e, ["deployedModels"]);
	if (s != null) {
		let e = s;
		Array.isArray(e) && (e = e.map((e) => f6(e))), M(n, ["endpoints"], e);
	}
	let c = N(e, ["labels"]);
	c != null && M(n, ["labels"], c);
	let l = N(e, ["_self"]);
	l != null && M(n, ["tunedModelInfo"], y8(l));
	let u = N(e, ["defaultCheckpointId"]);
	u != null && M(n, ["defaultCheckpointId"], u);
	let d = N(e, ["checkpoints"]);
	if (d != null) {
		let e = d;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["checkpoints"], e);
	}
	return n;
}
function Cb(e, t) {
	let n = {}, r = N(e, ["speakerVoiceConfigs"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => d8(e))), M(n, ["speakerVoiceConfigs"], e);
	}
	return n;
}
function wb(e, t) {
	let n = {}, r = N(e, ["mediaResolution"]);
	r != null && M(n, ["mediaResolution"], r);
	let i = N(e, ["toolCall"]);
	i != null && M(n, ["toolCall"], i);
	let a = N(e, ["toolResponse"]);
	a != null && M(n, ["toolResponse"], a);
	let o = N(e, ["audioTranscription"]);
	o != null && M(n, ["audioTranscription"], o);
	let s = N(e, ["codeExecutionResult"]);
	s != null && M(n, ["codeExecutionResult"], s);
	let c = N(e, ["executableCode"]);
	c != null && M(n, ["executableCode"], c);
	let l = N(e, ["fileData"]);
	l != null && M(n, ["fileData"], l);
	let u = N(e, ["functionCall"]);
	u != null && M(n, ["functionCall"], p6(u));
	let d = N(e, ["functionResponse"]);
	d != null && M(n, ["functionResponse"], d);
	let f = N(e, ["inlineData"]);
	f != null && M(n, ["inlineData"], f);
	let p = N(e, ["text"]);
	p != null && M(n, ["text"], p);
	let m = N(e, ["thought"]);
	m != null && M(n, ["thought"], m);
	let h = N(e, ["thoughtSignature"]);
	h != null && M(n, ["thoughtSignature"], h);
	let g = N(e, ["videoMetadata"]);
	g != null && M(n, ["videoMetadata"], g);
	let _ = N(e, ["partMetadata"]);
	_ != null && M(n, ["partMetadata"], _);
	let v = N(e, ["mediaProcessing"]);
	v != null && M(n, ["mediaProcessing"], v);
	let y = N(e, ["speechMetadata"]);
	y != null && M(n, ["speechMetadata"], y);
	let b = N(e, ["documentMetadata"]);
	b != null && M(n, ["documentMetadata"], b);
	let x = N(e, ["spreadsheetMetadata"]);
	x != null && M(n, ["spreadsheetMetadata"], x);
	let S = N(e, ["audioMetadata"]);
	S != null && M(n, ["audioMetadata"], S);
	let C = N(e, ["imageMetadata"]);
	return C != null && M(n, ["imageMetadata"], C), n;
}
function Tb(e, t) {
	let n = {}, r = N(e, ["mediaResolution"]);
	r != null && M(n, ["mediaResolution"], r);
	let i = N(e, ["toolCall"]);
	i != null && M(n, ["toolCall"], p8(i));
	let a = N(e, ["toolResponse"]);
	a != null && M(n, ["toolResponse"], h8(a));
	let o = N(e, ["audioTranscription"]);
	o != null && M(n, ["audioTranscription"], o);
	let s = N(e, ["codeExecutionResult"]);
	s != null && M(n, ["codeExecutionResult"], s);
	let c = N(e, ["executableCode"]);
	c != null && M(n, ["executableCode"], c);
	let l = N(e, ["fileData"]);
	l != null && M(n, ["fileData"], l);
	let u = N(e, ["functionCall"]);
	u != null && M(n, ["functionCall"], u);
	let d = N(e, ["functionResponse"]);
	d != null && M(n, ["functionResponse"], d);
	let f = N(e, ["inlineData"]);
	f != null && M(n, ["inlineData"], f);
	let p = N(e, ["text"]);
	p != null && M(n, ["text"], p);
	let m = N(e, ["thought"]);
	m != null && M(n, ["thought"], m);
	let h = N(e, ["thoughtSignature"]);
	h != null && M(n, ["thoughtSignature"], h);
	let g = N(e, ["videoMetadata"]);
	if (g != null && M(n, ["videoMetadata"], g), N(e, ["partMetadata"]) !== void 0) throw Error("partMetadata parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	let _ = N(e, ["mediaProcessing"]);
	_ != null && M(n, ["mediaProcessing"], _);
	let v = N(e, ["speechMetadata"]);
	v != null && M(n, ["speechMetadata"], v);
	let y = N(e, ["documentMetadata"]);
	y != null && M(n, ["documentMetadata"], y);
	let b = N(e, ["spreadsheetMetadata"]);
	b != null && M(n, ["spreadsheetMetadata"], b);
	let x = N(e, ["audioMetadata"]);
	x != null && M(n, ["audioMetadata"], x);
	let S = N(e, ["imageMetadata"]);
	return S != null && M(n, ["imageMetadata"], S), n;
}
function Eb(e, t, n) {
	let r = {}, i = N(e, ["numberOfImages"]);
	t !== void 0 && i != null && M(t, ["parameters", "sampleCount"], i);
	let a = N(e, ["baseSteps"]);
	t !== void 0 && a != null && M(t, ["parameters", "baseSteps"], a);
	let o = N(e, ["outputGcsUri"]);
	t !== void 0 && o != null && M(t, ["parameters", "storageUri"], o);
	let s = N(e, ["seed"]);
	t !== void 0 && s != null && M(t, ["parameters", "seed"], s);
	let c = N(e, ["safetyFilterLevel"]);
	t !== void 0 && c != null && M(t, ["parameters", "safetySetting"], c);
	let l = N(e, ["personGeneration"]);
	t !== void 0 && l != null && M(t, ["parameters", "personGeneration"], l);
	let u = N(e, ["addWatermark"]);
	t !== void 0 && u != null && M(t, ["parameters", "addWatermark"], u);
	let d = N(e, ["outputMimeType"]);
	t !== void 0 && d != null && M(t, [
		"parameters",
		"outputOptions",
		"mimeType"
	], d);
	let f = N(e, ["outputCompressionQuality"]);
	t !== void 0 && f != null && M(t, [
		"parameters",
		"outputOptions",
		"compressionQuality"
	], f);
	let p = N(e, ["enhancePrompt"]);
	t !== void 0 && p != null && M(t, ["parameters", "enhancePrompt"], p);
	let m = N(e, ["labels"]);
	return t !== void 0 && m != null && M(t, ["labels"], m), r;
}
function e8(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["source"]);
	a != null && n8(a, r);
	let o = N(t, ["config"]);
	return o != null && Eb(o, r), r;
}
function t8(e, t) {
	let n = {}, r = N(e, ["predictions"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => nb(e))), M(n, ["generatedImages"], e);
	}
	return n;
}
function n8(e, t, n) {
	let r = {}, i = N(e, ["prompt"]);
	t !== void 0 && i != null && M(t, ["instances[0]", "prompt"], i);
	let a = N(e, ["personImage"]);
	t !== void 0 && a != null && M(t, [
		"instances[0]",
		"personImage",
		"image"
	], fb(a));
	let o = N(e, ["productImages"]);
	if (t !== void 0 && o != null) {
		let e = o;
		Array.isArray(e) && (e = e.map((e) => function(e, t) {
			let n = {}, r = N(e, ["productImage"]);
			return r != null && M(n, ["image"], fb(r)), n;
		}(e))), M(t, ["instances[0]", "productImages"], e);
	}
	return r;
}
function r8(e, t) {
	let n = {}, r = N(e, ["referenceImage"]);
	r != null && M(n, ["referenceImage"], fb(r));
	let i = N(e, ["referenceId"]);
	i != null && M(n, ["referenceId"], i);
	let a = N(e, ["referenceType"]);
	a != null && M(n, ["referenceType"], a);
	let o = N(e, ["maskImageConfig"]);
	o != null && M(n, ["maskImageConfig"], yb(o));
	let s = N(e, ["controlImageConfig"]);
	s != null && M(n, ["controlImageConfig"], y3(s));
	let c = N(e, ["styleImageConfig"]);
	c != null && M(n, ["styleImageConfig"], c);
	let l = N(e, ["subjectImageConfig"]);
	return l != null && M(n, ["subjectImageConfig"], l), n;
}
function i8(e, t) {
	let n = {}, r = N(e, ["mimeType"]);
	r != null && M(n, ["mimeType"], r);
	let i = N(e, ["voiceSampleAudio"]);
	if (i != null && M(n, ["voiceSampleAudio"], i), N(e, ["consentAudio"]) !== void 0) throw Error("consentAudio parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	if (N(e, ["voiceConsentSignature"]) !== void 0) throw Error("voiceConsentSignature parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return n;
}
function a8(e, t) {
	let n = {}, r = N(e, ["safetyAttributes", "categories"]);
	r != null && M(n, ["categories"], r);
	let i = N(e, ["safetyAttributes", "scores"]);
	i != null && M(n, ["scores"], i);
	let a = N(e, ["contentType"]);
	return a != null && M(n, ["contentType"], a), n;
}
function o8(e, t) {
	let n = {}, r = N(e, ["category"]);
	if (r != null && M(n, ["category"], r), N(e, ["method"]) !== void 0) throw Error("method parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let i = N(e, ["threshold"]);
	return i != null && M(n, ["threshold"], i), n;
}
function s8(e, t, n) {
	let r = {}, i = N(e, ["mode"]);
	t !== void 0 && i != null && M(t, ["parameters", "mode"], i);
	let a = N(e, ["maxPredictions"]);
	t !== void 0 && a != null && M(t, ["parameters", "maxPredictions"], a);
	let o = N(e, ["confidenceThreshold"]);
	t !== void 0 && o != null && M(t, ["parameters", "confidenceThreshold"], o);
	let s = N(e, ["maskDilation"]);
	t !== void 0 && s != null && M(t, ["parameters", "maskDilation"], s);
	let c = N(e, ["binaryColorThreshold"]);
	t !== void 0 && c != null && M(t, ["parameters", "binaryColorThreshold"], c);
	let l = N(e, ["labels"]);
	return t !== void 0 && l != null && M(t, ["labels"], l), r;
}
function c8(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["source"]);
	a != null && u8(a, r);
	let o = N(t, ["config"]);
	return o != null && s8(o, r), r;
}
function l8(e, t) {
	let n = {}, r = N(e, ["predictions"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => rb(e))), M(n, ["generatedMasks"], e);
	}
	return n;
}
function u8(e, t, n) {
	let r = {}, i = N(e, ["prompt"]);
	t !== void 0 && i != null && M(t, ["instances[0]", "prompt"], i);
	let a = N(e, ["image"]);
	t !== void 0 && a != null && M(t, ["instances[0]", "image"], fb(a));
	let o = N(e, ["scribbleImage"]);
	return t !== void 0 && o != null && M(t, ["instances[0]", "scribble"], function(e, t) {
		let n = {}, r = N(e, ["image"]);
		return r != null && M(n, ["image"], fb(r)), n;
	}(o)), r;
}
function d8(e, t) {
	let n = {}, r = N(e, ["speaker"]);
	r != null && M(n, ["speaker"], r);
	let i = N(e, ["voiceConfig"]);
	return i != null && M(n, ["voiceConfig"], ax(i)), n;
}
function f8(e, t) {
	let n = {}, r = N(e, ["voiceConfig"]);
	r != null && M(n, ["voiceConfig"], ax(r));
	let i = N(e, ["languageCode"]);
	i != null && M(n, ["languageCode"], i);
	let a = N(e, ["multiSpeakerVoiceConfig"]);
	if (a != null && M(n, ["multiSpeakerVoiceConfig"], Cb(a)), N(e, ["textNormalization"]) !== void 0) throw Error("textNormalization parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return n;
}
function p8(e, t) {
	let n = {}, r = N(e, ["id"]);
	r != null && M(n, ["id"], r);
	let i = N(e, ["toolType"]);
	i != null && M(n, ["toolType"], i);
	let a = N(e, ["args"]);
	if (a != null && M(n, ["args"], a), N(e, ["toolName"]) !== void 0) throw Error("toolName parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return n;
}
function m8(e, t) {
	let n = {}, r = N(e, ["functionCallingConfig"]);
	r != null && M(n, ["functionCallingConfig"], m6(r));
	let i = N(e, ["retrievalConfig"]);
	i != null && M(n, ["retrievalConfig"], i);
	let a = N(e, ["includeServerSideToolInvocations"]);
	return a != null && M(n, ["includeServerSideToolInvocations"], a), n;
}
function h8(e, t) {
	let n = {}, r = N(e, ["id"]);
	r != null && M(n, ["id"], r);
	let i = N(e, ["toolType"]);
	i != null && M(n, ["toolType"], i);
	let a = N(e, ["response"]);
	return a != null && M(n, ["response"], a), n;
}
function g8(e, t) {
	let n = {};
	if (N(e, ["retrieval"]) !== void 0) throw Error("retrieval parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let r = N(e, ["googleMaps"]);
	r != null && M(n, ["googleMaps"], sb(r));
	let i = N(e, ["mcpServers"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["mcpServers"], e);
	}
	let a = N(e, ["codeExecution"]);
	a != null && M(n, ["codeExecution"], a);
	let o = N(e, ["computerUse"]);
	if (o != null && M(n, ["computerUse"], o), N(e, ["enterpriseWebSearch"]) !== void 0) throw Error("enterpriseWebSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["exaAiSearch"]) !== void 0) throw Error("exaAiSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let s = N(e, ["functionDeclarations"]);
	if (s != null) {
		let e = s;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["functionDeclarations"], e);
	}
	let c = N(e, ["googleSearch"]);
	c != null && M(n, ["googleSearch"], cb(c));
	let l = N(e, ["googleSearchRetrieval"]);
	if (l != null && M(n, ["googleSearchRetrieval"], l), N(e, ["parallelAiSearch"]) !== void 0) throw Error("parallelAiSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let u = N(e, ["urlContext"]);
	u != null && M(n, ["urlContext"], u);
	let d = N(e, ["fileSearch"]);
	return d != null && M(n, ["fileSearch"], d), n;
}
function _8(e, t) {
	let n = {}, r = N(e, ["retrieval"]);
	r != null && M(n, ["retrieval"], r);
	let i = N(e, ["googleMaps"]);
	i != null && M(n, ["googleMaps"], i);
	let a = N(e, ["mcpServers"]);
	if (a != null) {
		let e = a;
		Array.isArray(e) && (e = e.map((e) => bb(e))), M(n, ["mcpServers"], e);
	}
	let o = N(e, ["codeExecution"]);
	o != null && M(n, ["codeExecution"], o);
	let s = N(e, ["computerUse"]);
	s != null && M(n, ["computerUse"], s);
	let c = N(e, ["enterpriseWebSearch"]);
	c != null && M(n, ["enterpriseWebSearch"], c);
	let l = N(e, ["exaAiSearch"]);
	l != null && M(n, ["exaAiSearch"], l);
	let u = N(e, ["functionDeclarations"]);
	if (u != null) {
		let e = u;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["functionDeclarations"], e);
	}
	let d = N(e, ["googleSearch"]);
	d != null && M(n, ["googleSearch"], d);
	let f = N(e, ["googleSearchRetrieval"]);
	f != null && M(n, ["googleSearchRetrieval"], f);
	let p = N(e, ["parallelAiSearch"]);
	p != null && M(n, ["parallelAiSearch"], p);
	let m = N(e, ["urlContext"]);
	if (m != null && M(n, ["urlContext"], m), N(e, ["fileSearch"]) !== void 0) throw Error("fileSearch parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return n;
}
function v8(e, t) {
	let n = {}, r = N(e, ["baseModel"]);
	r != null && M(n, ["baseModel"], r);
	let i = N(e, ["createTime"]);
	i != null && M(n, ["createTime"], i);
	let a = N(e, ["updateTime"]);
	return a != null && M(n, ["updateTime"], a), n;
}
function y8(e, t) {
	let n = {}, r = N(e, ["labels", "google-vertex-llm-tuning-base-model-id"]);
	r != null && M(n, ["baseModel"], r);
	let i = N(e, ["createTime"]);
	i != null && M(n, ["createTime"], i);
	let a = N(e, ["updateTime"]);
	return a != null && M(n, ["updateTime"], a), n;
}
function b8(e, t, n) {
	let r = {}, i = N(e, ["displayName"]);
	t !== void 0 && i != null && M(t, ["displayName"], i);
	let a = N(e, ["description"]);
	t !== void 0 && a != null && M(t, ["description"], a);
	let o = N(e, ["defaultCheckpointId"]);
	return t !== void 0 && o != null && M(t, ["defaultCheckpointId"], o), r;
}
function x8(e, t, n) {
	let r = {}, i = N(e, ["displayName"]);
	t !== void 0 && i != null && M(t, ["displayName"], i);
	let a = N(e, ["description"]);
	t !== void 0 && a != null && M(t, ["description"], a);
	let o = N(e, ["defaultCheckpointId"]);
	return t !== void 0 && o != null && M(t, ["defaultCheckpointId"], o), r;
}
function S8(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "name"], P(e, i));
	let a = N(t, ["config"]);
	return a != null && b8(a, r), r;
}
function C8(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["config"]);
	return a != null && x8(a, r), r;
}
function w8(e, t, n) {
	let r = {}, i = N(e, ["outputGcsUri"]);
	t !== void 0 && i != null && M(t, ["parameters", "storageUri"], i);
	let a = N(e, ["safetyFilterLevel"]);
	t !== void 0 && a != null && M(t, ["parameters", "safetySetting"], a);
	let o = N(e, ["personGeneration"]);
	t !== void 0 && o != null && M(t, ["parameters", "personGeneration"], o);
	let s = N(e, ["includeRaiReason"]);
	t !== void 0 && s != null && M(t, ["parameters", "includeRaiReason"], s);
	let c = N(e, ["outputMimeType"]);
	t !== void 0 && c != null && M(t, [
		"parameters",
		"outputOptions",
		"mimeType"
	], c);
	let l = N(e, ["outputCompressionQuality"]);
	t !== void 0 && l != null && M(t, [
		"parameters",
		"outputOptions",
		"compressionQuality"
	], l);
	let u = N(e, ["enhanceInputImage"]);
	t !== void 0 && u != null && M(t, [
		"parameters",
		"upscaleConfig",
		"enhanceInputImage"
	], u);
	let d = N(e, ["imagePreservationFactor"]);
	t !== void 0 && d != null && M(t, [
		"parameters",
		"upscaleConfig",
		"imagePreservationFactor"
	], d);
	let f = N(e, ["labels"]);
	t !== void 0 && f != null && M(t, ["labels"], f);
	let p = N(e, ["numberOfImages"]);
	t !== void 0 && p != null && M(t, ["parameters", "sampleCount"], p);
	let m = N(e, ["mode"]);
	return t !== void 0 && m != null && M(t, ["parameters", "mode"], m), r;
}
function T8(e, t, n) {
	let r = {}, i = N(t, ["model"]);
	i != null && M(r, ["_url", "model"], P(e, i));
	let a = N(t, ["image"]);
	a != null && M(r, ["instances[0]", "image"], fb(a));
	let o = N(t, ["upscaleFactor"]);
	o != null && M(r, [
		"parameters",
		"upscaleConfig",
		"upscaleFactor"
	], o);
	let s = N(t, ["config"]);
	return s != null && w8(s, r), r;
}
function E8(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["predictions"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => nb(e))), M(n, ["generatedImages"], e);
	}
	return n;
}
function ex(e, t) {
	let n = {}, r = N(e, ["candidatesTokenCount"]);
	r != null && M(n, ["responseTokenCount"], r);
	let i = N(e, ["candidatesTokensDetails"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["responseTokensDetails"], e);
	}
	let a = N(e, ["cacheTokensDetails"]);
	if (a != null) {
		let e = a;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["cacheTokensDetails"], e);
	}
	let o = N(e, ["cachedContentTokenCount"]);
	o != null && M(n, ["cachedContentTokenCount"], o);
	let s = N(e, ["promptTokenCount"]);
	s != null && M(n, ["promptTokenCount"], s);
	let c = N(e, ["promptTokensDetails"]);
	if (c != null) {
		let e = c;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["promptTokensDetails"], e);
	}
	let l = N(e, ["thoughtsTokenCount"]);
	l != null && M(n, ["thoughtsTokenCount"], l);
	let u = N(e, ["toolUsePromptTokenCount"]);
	u != null && M(n, ["toolUsePromptTokenCount"], u);
	let d = N(e, ["toolUsePromptTokensDetails"]);
	if (d != null) {
		let e = d;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["toolUsePromptTokensDetails"], e);
	}
	let f = N(e, ["totalTokenCount"]);
	f != null && M(n, ["totalTokenCount"], f);
	let p = N(e, ["trafficType"]);
	return p != null && M(n, ["trafficType"], p), n;
}
function tx(e, t) {
	let n = {}, r = N(e, ["gcsUri"]);
	r != null && M(n, ["uri"], r);
	let i = N(e, ["bytesBase64Encoded"]);
	i != null && M(n, ["videoBytes"], rs(i));
	let a = N(e, ["mimeType"]);
	return a != null && M(n, ["mimeType"], a), n;
}
function nx(e, t) {
	let n = {}, r = N(e, ["image"]);
	r != null && M(n, ["_self"], fb(r));
	let i = N(e, ["maskMode"]);
	return i != null && M(n, ["maskMode"], i), n;
}
function rx(e, t) {
	let n = {}, r = N(e, ["image"]);
	r != null && M(n, ["image"], fb(r));
	let i = N(e, ["referenceType"]);
	return i != null && M(n, ["referenceType"], i), n;
}
function ix(e, t) {
	let n = {}, r = N(e, ["uri"]);
	r != null && M(n, ["gcsUri"], r);
	let i = N(e, ["videoBytes"]);
	i != null && M(n, ["bytesBase64Encoded"], rs(i));
	let a = N(e, ["mimeType"]);
	return a != null && M(n, ["mimeType"], a), n;
}
function ax(e, t) {
	let n = {}, r = N(e, ["replicatedVoiceConfig"]);
	r != null && M(n, ["replicatedVoiceConfig"], i8(r));
	let i = N(e, ["prebuiltVoiceConfig"]);
	i != null && M(n, ["prebuiltVoiceConfig"], i);
	let a = N(e, ["voice"]);
	return a != null && M(n, ["voice"], a), n;
}
var ox = "v1";
function sx(e, t, n) {
	let r = {}, i = N(t, ["displayName"]);
	n !== void 0 && i != null && M(n, ["displayName"], i);
	let a = N(t, ["embeddingModel"]);
	return n !== void 0 && a != null && M(n, ["embeddingModel"], P(e, a)), r;
}
function cx(e, t) {
	let n = {}, r = N(t, ["config"]);
	return r != null && sx(e, r, n), n;
}
function lx(e) {
	let t = {}, n = N(e, ["name"]);
	n != null && M(t, ["_url", "name"], n);
	let r = N(e, ["config"]);
	return r != null && function(e, t) {
		let n = {}, r = N(e, ["force"]);
		return t !== void 0 && r != null && M(t, ["_query", "force"], r), n;
	}(r, t), t;
}
function ux(e) {
	let t = {}, n = N(e, ["name"]);
	return n != null && M(t, ["_url", "name"], n), t;
}
function dx(e, t) {
	let n = {}, r = N(e, ["customMetadata"]);
	if (t !== void 0 && r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["customMetadata"], e);
	}
	let i = N(e, ["chunkingConfig"]);
	return t !== void 0 && i != null && M(t, ["chunkingConfig"], i), n;
}
function fx(e) {
	let t = {}, n = N(e, ["name"]);
	n != null && M(t, ["name"], n);
	let r = N(e, ["metadata"]);
	r != null && M(t, ["metadata"], r);
	let i = N(e, ["done"]);
	i != null && M(t, ["done"], i);
	let a = N(e, ["error"]);
	a != null && M(t, ["error"], a);
	let o = N(e, ["response"]);
	return o != null && M(t, ["response"], mx(o)), t;
}
function px(e) {
	let t = {}, n = N(e, ["fileSearchStoreName"]);
	n != null && M(t, ["_url", "file_search_store_name"], n);
	let r = N(e, ["fileName"]);
	r != null && M(t, ["fileName"], r);
	let i = N(e, ["config"]);
	return i != null && dx(i, t), t;
}
function mx(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["parent"]);
	r != null && M(t, ["parent"], r);
	let i = N(e, ["documentName"]);
	return i != null && M(t, ["documentName"], i), t;
}
function hx(e, t) {
	let n = {}, r = N(e, ["pageSize"]);
	t !== void 0 && r != null && M(t, ["_query", "pageSize"], r);
	let i = N(e, ["pageToken"]);
	return t !== void 0 && i != null && M(t, ["_query", "pageToken"], i), n;
}
function gx(e) {
	let t = {}, n = N(e, ["config"]);
	return n != null && hx(n, t), t;
}
function _x(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["nextPageToken"]);
	r != null && M(t, ["nextPageToken"], r);
	let i = N(e, ["fileSearchStores"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["fileSearchStores"], e);
	}
	return t;
}
function vx(e, t) {
	let n = {}, r = N(e, ["mimeType"]);
	t !== void 0 && r != null && M(t, ["mimeType"], r);
	let i = N(e, ["displayName"]);
	t !== void 0 && i != null && M(t, ["displayName"], i);
	let a = N(e, ["customMetadata"]);
	if (t !== void 0 && a != null) {
		let e = a;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["customMetadata"], e);
	}
	let o = N(e, ["chunkingConfig"]);
	return t !== void 0 && o != null && M(t, ["chunkingConfig"], o), n;
}
function yx(e) {
	let t = {}, n = N(e, ["fileSearchStoreName"]);
	n != null && M(t, ["_url", "file_search_store_name"], n);
	let r = N(e, ["config"]);
	return r != null && vx(r, t), t;
}
function bx(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	return n != null && M(t, ["sdkHttpResponse"], n), t;
}
var xx = "Content-Type", Sx = "X-Server-Timeout", Cx = "User-Agent", wx = "x-goog-api-client", Tx = "google-genai-sdk/3.8.0", Ex = "v1beta1", e5, t5 = /* @__PURE__ */ new Set(["us", "eu"]), n5 = Symbol.for("undici.globalDispatcher.1");
function r5() {
	return typeof globalThis.process?.versions?.node == "string";
}
function i5() {
	return { dispatch(e, t) {
		let n = globalThis[n5];
		if (!n && typeof Headers < "u" && (new Headers(), n = globalThis[n5]), !n || typeof n.dispatch != "function") throw Error("Undici globalDispatcher is not available.");
		return n.dispatch(Object.assign(Object.assign({}, e), {
			headersTimeout: 0,
			bodyTimeout: 0
		}), t);
	} };
}
function a5(e, t) {
	let n = () => {};
	if (!(e && e > 0) && !t) return {
		signal: void 0,
		dispose: n
	};
	let r = new AbortController(), i;
	e && e > 0 && (i = setTimeout(() => r.abort(), e)) && typeof i.unref == "function" && i.unref();
	let a = () => r.abort();
	return t && (t.aborted ? r.abort() : t.addEventListener("abort", a)), {
		signal: r.signal,
		dispose: () => {
			i !== void 0 && clearTimeout(i), t?.removeEventListener("abort", a);
		}
	};
}
var o5 = 5, s5 = 1, c5 = 60, l5 = 2, u5 = 1, d5 = [
	408,
	429,
	500,
	502,
	503,
	504,
	529
], f5 = class {
	constructor(e) {
		this.clientOptions = Object.assign({}, e), this.customBaseUrl = e.httpOptions?.baseUrl;
		let t = {};
		if (this.clientOptions.vertexai) {
			if (this.clientOptions.location || this.clientOptions.apiKey || this.customBaseUrl || (this.clientOptions.location = "global"), !(this.clientOptions.project && this.clientOptions.location || this.clientOptions.apiKey) && !this.customBaseUrl) throw Error("Authentication is not set up. Please provide either a project and location, or an API key, or a custom base URL.");
			let n = e.project && e.location || !!e.apiKey;
			this.customBaseUrl && !n ? (t.baseUrl = this.customBaseUrl, this.clientOptions.project = void 0, this.clientOptions.location = void 0) : this.clientOptions.apiKey && !this.clientOptions.project || this.clientOptions.location === "global" ? t.baseUrl = "https://aiplatform.googleapis.com/" : this.clientOptions.project && this.clientOptions.location && t5.has(this.clientOptions.location) ? t.baseUrl = `https://aiplatform.${this.clientOptions.location}.rep.googleapis.com/` : this.clientOptions.project && this.clientOptions.location && (t.baseUrl = `https://${this.clientOptions.location}-aiplatform.googleapis.com/`), t.apiVersion = this.clientOptions.apiVersion ?? Ex;
		} else this.clientOptions.apiKey || console.warn("API key should be set when using the Gemini API."), t.apiVersion = this.clientOptions.apiVersion ?? e5 ?? ox, t.baseUrl = "https://generativelanguage.googleapis.com/";
		t.headers = this.getDefaultHeaders(), this.clientOptions.httpOptions = t, e.httpOptions && (this.clientOptions.httpOptions = this.patchHttpOptions(t, e.httpOptions));
	}
	isVertexAI() {
		return this.clientOptions.vertexai ?? !1;
	}
	getProject() {
		return this.clientOptions.project;
	}
	getLocation() {
		return this.clientOptions.location;
	}
	getCustomBaseUrl() {
		return this.customBaseUrl;
	}
	async getAuthHeaders() {
		let e = new Headers();
		return await this.clientOptions.auth.addAuthHeaders(e), e;
	}
	getApiVersion() {
		if (this.clientOptions.httpOptions && this.clientOptions.httpOptions.apiVersion !== void 0) return this.clientOptions.httpOptions.apiVersion;
		throw Error("API version is not set.");
	}
	getBaseUrl() {
		if (this.clientOptions.httpOptions && this.clientOptions.httpOptions.baseUrl !== void 0) return this.clientOptions.httpOptions.baseUrl;
		throw Error("Base URL is not set.");
	}
	getRequestUrl() {
		return this.getRequestUrlInternal(this.clientOptions.httpOptions);
	}
	getHeaders() {
		if (this.clientOptions.httpOptions && this.clientOptions.httpOptions.headers !== void 0) return this.clientOptions.httpOptions.headers;
		throw Error("Headers are not set.");
	}
	getFetch() {
		return this.clientOptions.httpOptions?.fetch;
	}
	getTimeout() {
		return this.clientOptions.httpOptions?.timeout;
	}
	getRequestUrlInternal(e) {
		if (!e || e.baseUrl === void 0 || e.apiVersion === void 0) throw Error("HTTP options are not correctly set.");
		let t = [e.baseUrl.endsWith("/") ? e.baseUrl.slice(0, -1) : e.baseUrl];
		return e.apiVersion && e.apiVersion !== "" && t.push(e.apiVersion), t.join("/");
	}
	getBaseResourcePath() {
		return `projects/${this.clientOptions.project}/locations/${this.clientOptions.location}`;
	}
	getApiKey() {
		return this.clientOptions.apiKey;
	}
	getWebsocketBaseUrl() {
		let e = this.getBaseUrl(), t = new URL(e);
		return t.protocol = t.protocol == "http:" ? "ws" : "wss", t.toString();
	}
	setBaseUrl(e) {
		if (this.clientOptions.httpOptions) this.clientOptions.httpOptions.baseUrl = e;
		else throw Error("HTTP options are not correctly set.");
	}
	resolveApiVersionInPath(e, t) {
		let n = "{api_version}";
		return t === "" ? e.replaceAll(`${n}/`, "").replaceAll(`/${n}`, "").replaceAll(n, "") : e.replaceAll(n, t);
	}
	constructUrl(e, t, n) {
		if (e.includes("{api_version}")) {
			if (!t || t.baseUrl === void 0 || t.apiVersion === void 0) throw Error("HTTP options are not correctly set.");
			let r = [t.baseUrl.endsWith("/") ? t.baseUrl.slice(0, -1) : t.baseUrl];
			n && r.push(this.getBaseResourcePath());
			let i = this.resolveApiVersionInPath(e, t.apiVersion);
			return i !== "" && r.push(i), new URL(`${r.join("/")}`);
		}
		let r = [this.getRequestUrlInternal(t)];
		return n && r.push(this.getBaseResourcePath()), e !== "" && r.push(e), new URL(`${r.join("/")}`);
	}
	shouldPrependVertexProjectPath(e, t) {
		return !(t.baseUrl && t.baseUrlResourceScope === Er.COLLECTION || !this.clientOptions.vertexai || !this.clientOptions.project || !this.clientOptions.location || e.path.startsWith("projects/") || e.httpMethod === "GET" && e.path.startsWith("publishers/google/models"));
	}
	async request(e) {
		let t = this.clientOptions.httpOptions;
		e.httpOptions && (t = this.patchHttpOptions(this.clientOptions.httpOptions, e.httpOptions));
		let n = this.shouldPrependVertexProjectPath(e, t), r = this.constructUrl(e.path, t, n);
		if (e.queryParams) for (let [t, n] of Object.entries(e.queryParams)) r.searchParams.append(t, String(n));
		let i = {};
		if (e.httpMethod === "GET") {
			if (e.body && e.body !== "{}") throw Error("Request body should be empty for GET request, but got non empty request body");
		} else i.body = e.body;
		return i = await this.includeExtraHttpOptionsToRequestInit(i, t, r.toString()), this.unaryApiCall(r, i, e.httpMethod, t.retryOptions, t.timeout, e.abortSignal, t.fetch);
	}
	patchHttpOptions(e, t) {
		let n = JSON.parse(JSON.stringify(e));
		e.fetch && (n.fetch = e.fetch);
		for (let [e, r] of Object.entries(t)) typeof r == "object" ? n[e] = Object.assign(Object.assign({}, n[e]), r) : r !== void 0 && (n[e] = r);
		return n;
	}
	async requestStream(e) {
		let t = this.clientOptions.httpOptions;
		e.httpOptions && (t = this.patchHttpOptions(this.clientOptions.httpOptions, e.httpOptions));
		let n = this.shouldPrependVertexProjectPath(e, t), r = this.constructUrl(e.path, t, n);
		r.searchParams.has("alt") && r.searchParams.get("alt") === "sse" || r.searchParams.set("alt", "sse");
		let i = {};
		return i.body = e.body, i = await this.includeExtraHttpOptionsToRequestInit(i, t, r.toString()), this.streamApiCall(r, i, e.httpMethod, t.retryOptions, t.timeout, e.abortSignal, t.fetch);
	}
	async includeExtraHttpOptionsToRequestInit(e, t, n) {
		return r5() && !t?.fetch && !("dispatcher" in e) && (e.dispatcher = i5()), t && t.extraBody !== null && h5(e, t.extraBody), e.headers = await this.getHeadersInternal(t, n), e;
	}
	async unaryApiCall(e, t, n, r, i, a, o) {
		return this.apiCall(e.toString(), Object.assign(Object.assign({}, t), { method: n }), r, i, a, o).then(async (e) => (await m5(e), new na(e))).catch((e) => {
			throw e instanceof Error ? e : Error(`exception ${e} sending request`, { cause: e });
		});
	}
	async streamApiCall(e, t, n, r, i, a, o) {
		return this.apiCall(e.toString(), Object.assign(Object.assign({}, t), { method: n }), r, i, a, o).then(async (e) => (await m5(e), this.processStreamResponse(e))).catch((e) => {
			throw e instanceof Error ? e : Error(`exception ${e} sending request`, { cause: e });
		});
	}
	processStreamResponse(e) {
		return E(this, arguments, function* () {
			let t = (e?.body)?.getReader(), n = new TextDecoder("utf-8");
			if (!t) throw Error("Response body is empty");
			try {
				let r = "", i = [
					"\n\n",
					"\r\r",
					"\r\n\r\n"
				];
				for (;;) {
					let { done: a, value: o } = yield T(t.read());
					if (a) {
						if (r.trim().length > 0) throw Error("Incomplete JSON segment at the end");
						break;
					}
					let s = n.decode(o, { stream: !0 });
					p5(s), r += s;
					let c = -1, l = 0;
					for (;;) {
						c = -1, l = 0;
						for (let e of i) {
							let t = r.indexOf(e);
							t !== -1 && (c === -1 || t < c) && (c = t, l = e.length);
						}
						if (c === -1) break;
						let t = r.substring(0, c);
						r = r.substring(c + l);
						let n = t.trim();
						if (n.startsWith("data:")) {
							let t = n.substring(5).trim();
							p5(t);
							try {
								yield yield T(new na(new Response(t, {
									headers: e?.headers,
									status: e?.status,
									statusText: e?.statusText
								})));
							} catch (e) {
								throw Error(`exception parsing stream chunk ${t}. ${e}`);
							}
						}
					}
				}
			} finally {
				t.releaseLock();
			}
		});
	}
	async apiCall(e, t, n, r, i, a) {
		let o = a ?? fetch, s = n?.httpStatusCodes ?? d5, c = async () => {
			let a = a5(r, i), c;
			try {
				c = await o(e, Object.assign(Object.assign({}, t), { signal: a.signal }));
			} catch (e) {
				throw a.dispose(), e;
			}
			if (!n || c.ok || !s.includes(c.status)) return c;
			try {
				await m5(c);
			} finally {
				a.dispose();
			}
			return c;
		};
		if (!n) return c();
		let l = Math.max(1, n.attempts ?? o5), u = Math.round((n.initialDelay ?? s5) * 1e3), d = Math.max(u, Math.round((n.maxDelay ?? c5) * 1e3));
		return (0, f.default)(c, {
			retries: l - 1,
			factor: n.expBase ?? l5,
			minTimeout: u,
			maxTimeout: d,
			randomize: (n.jitter ?? u5) > 0,
			onFailedAttempt: (e) => {
				if (i?.aborted) throw e.error ?? e;
			}
		});
	}
	getDefaultHeaders() {
		let e = {}, t = Tx + " " + this.clientOptions.userAgentExtra;
		return e[Cx] = t, e[wx] = t, e[xx] = "application/json", e;
	}
	async getHeadersInternal(e, t) {
		let n = new Headers();
		if (e && e.headers) for (let [t, r] of Object.entries(e.headers)) n.append(t, r);
		return e?.timeout && e.timeout > 0 && n.append(Sx, String(Math.ceil(e.timeout / 1e3))), await this.clientOptions.auth.addAuthHeaders(n, t), n;
	}
	getFileName(e) {
		let t = "";
		return typeof e == "string" && (t = e.replace(/[/\\]+$/, ""), t = t.split(/[/\\]/).pop() ?? ""), t;
	}
	async uploadFile(e, t) {
		let n = {};
		t != null && (n.mimeType = t.mimeType, n.name = t.name, n.displayName = t.displayName), n.name && !n.name.startsWith("files/") && (n.name = `files/${n.name}`);
		let r = this.clientOptions.uploader, i = await r.stat(e);
		n.sizeBytes = String(i.size);
		let a = t?.mimeType ?? i.type;
		if (a === void 0 || a === "") throw Error("Can not determine mimeType. Please provide mimeType in the config.");
		n.mimeType = a;
		let o = { file: n }, s = this.getFileName(e), c = await this.fetchUploadUrl("upload/{api_version}/files", n.sizeBytes, n.mimeType, s, o, t?.httpOptions);
		return r.upload(e, c, this);
	}
	async uploadFileToFileSearchStore(e, t, n) {
		let r = this.clientOptions.uploader, i = await r.stat(t), a = String(i.size), o = n?.mimeType ?? i.type;
		if (o === void 0 || o === "") throw Error("Can not determine mimeType. Please provide mimeType in the config.");
		let s = `upload/{api_version}/${e}:uploadToFileSearchStore`, c = this.getFileName(t), l = {};
		n != null && vx(n, l);
		let u = await this.fetchUploadUrl(s, a, o, c, l, n?.httpOptions);
		return r.uploadToFileSearchStore(t, u, this);
	}
	async downloadFile(e) {
		await this.clientOptions.downloader.download(e, this);
	}
	async fetchUploadUrl(e, t, n, r, i, a) {
		let o = Object.assign(Object.assign({}, a), { headers: Object.assign(Object.assign(Object.assign({}, a?.headers), {
			"Content-Type": "application/json",
			"X-Goog-Upload-Protocol": "resumable",
			"X-Goog-Upload-Command": "start",
			"X-Goog-Upload-Header-Content-Length": `${t}`,
			"X-Goog-Upload-Header-Content-Type": `${n}`
		}), r ? { "X-Goog-Upload-File-Name": r } : {}) }), s = await this.request({
			path: e,
			body: JSON.stringify(i),
			httpMethod: "POST",
			httpOptions: o
		});
		if (!s || !s?.headers) throw Error("Server did not return an HttpResponse or the returned HttpResponse did not have headers.");
		let c = s?.headers?.["x-goog-upload-url"];
		if (c === void 0) throw Error("Failed to get upload url. Server did not return the x-google-upload-url in the headers");
		return c;
	}
};
function p5(e) {
	try {
		let t = JSON.parse(e);
		if (typeof t == "object" && t && "error" in t && t.error !== null && typeof t.error == "object") {
			let e = t.error, n = e.status, r = e.code, i = `got status: ${n}. ${JSON.stringify(t)}`;
			if (typeof r == "number" && r >= 400 && r < 600) throw new ad({
				message: i,
				status: r
			});
		}
	} catch (e) {
		if (e?.name === "ApiError") throw e;
	}
}
async function m5(e) {
	if (e === void 0) throw Error("response is undefined");
	if (!e.ok) {
		let t = e.status, n;
		n = e.headers.get("content-type")?.includes("application/json") ? await e.json() : { error: {
			message: await e.text(),
			code: e.status,
			status: e.statusText
		} };
		let r = JSON.stringify(n);
		throw t >= 400 && t < 600 ? new ad({
			message: r,
			status: t
		}) : Error(r);
	}
}
function h5(e, t) {
	if (!t || Object.keys(t).length === 0) return;
	if (e.body instanceof Blob) {
		console.warn("includeExtraBodyToRequestInit: extraBody provided but current request body is a Blob. extraBody will be ignored as merging is not supported for Blob bodies.");
		return;
	}
	let n = {};
	if (typeof e.body == "string" && e.body.length > 0) try {
		let t = JSON.parse(e.body);
		if (typeof t == "object" && t && !Array.isArray(t)) n = t;
		else {
			console.warn("includeExtraBodyToRequestInit: Original request body is valid JSON but not a non-array object. Skip applying extraBody to the request body.");
			return;
		}
	} catch {
		console.warn("includeExtraBodyToRequestInit: Original request body is not valid JSON. Skip applying extraBody to the request body.");
		return;
	}
	function r(e, t) {
		let n = Object.assign({}, e);
		for (let e in t) if (Object.prototype.hasOwnProperty.call(t, e)) {
			let i = t[e], a = n[e];
			i && typeof i == "object" && !Array.isArray(i) && a && typeof a == "object" && !Array.isArray(a) ? n[e] = r(a, i) : (a && i && typeof a != typeof i && console.warn(`includeExtraBodyToRequestInit:deepMerge: Type mismatch for key "${e}". Original type: ${typeof a}, New type: ${typeof i}. Overwriting.`), n[e] = i);
		}
		return n;
	}
	let i = r(n, t);
	e.body = JSON.stringify(i);
}
var g5 = "mcp_used/unknown", _5 = !1;
function v5(e) {
	for (let t of e) if (b5(t) || typeof t == "object" && "inputSchema" in t) return !0;
	return _5;
}
function y5(e) {
	e[wx] = ((e[wx] ?? "") + ` ${g5}`).trimStart();
}
function b5(e) {
	return typeof e == "object" && !!e && e instanceof S5;
}
function x5(e) {
	return E(this, arguments, function* (e, t = 100) {
		let n, r = 0;
		for (; r < t;) {
			let t = yield T(e.listTools({ cursor: n }));
			for (let e of t.tools) yield yield T(e), r++;
			if (!t.nextCursor) break;
			n = t.nextCursor;
		}
	});
}
var S5 = class e {
	constructor(e = [], t) {
		this.mcpTools = [], this.functionNameToMcpClient = {}, this.mcpClients = e, this.config = t;
	}
	static create(t, n) {
		return new e(t, n);
	}
	async initialize() {
		var e, t, n, r;
		if (this.mcpTools.length > 0) return;
		let i = {}, a = [];
		for (let l of this.mcpClients) try {
			for (var o = !0, s = (t = void 0, D(x5(l))), c; c = await s.next(), !(e = c.done); o = !0) {
				r = c.value, o = !1;
				let e = r;
				a.push(e);
				let t = e.name;
				if (i[t]) throw Error(`Duplicate function name ${t} found in MCP tools. Please ensure function names are unique.`);
				i[t] = l;
			}
		} catch (e) {
			t = { error: e };
		} finally {
			try {
				!o && !e && (n = s.return) && await n.call(s);
			} finally {
				if (t) throw t.error;
			}
		}
		this.mcpTools = a, this.functionNameToMcpClient = i;
	}
	async tool() {
		return await this.initialize(), ls(this.mcpTools, this.config);
	}
	async callTool(e) {
		await this.initialize();
		let t = [];
		for (let n of e) if (n.name in this.functionNameToMcpClient) {
			let e = this.functionNameToMcpClient[n.name], r;
			this.config.timeout && (r = { timeout: this.config.timeout });
			let i = await e.callTool({
				name: n.name,
				arguments: n.args
			}, void 0, r);
			t.push({ functionResponse: {
				name: n.name,
				response: i.isError ? { error: i } : i
			} });
		}
		return t;
	}
};
async function C5(e, t, n) {
	let r = new ao(), i;
	i = n.data instanceof Blob ? JSON.parse(await n.data.text()) : JSON.parse(n.data), Object.assign(r, i), t(r);
}
var w5 = class {
	constructor(e, t, n) {
		this.apiClient = e, this.auth = t, this.webSocketFactory = n;
	}
	async connect(e) {
		if (this.apiClient.isVertexAI()) throw Error("Live music is not supported for Vertex AI.");
		console.warn("Live music generation is experimental and may change in future versions.");
		let t = this.apiClient.getWebsocketBaseUrl(), n = this.apiClient.getApiVersion(), r = e7(this.apiClient.getDefaultHeaders()), i = `${t}/ws/google.ai.generativelanguage.${n}.GenerativeService.BidiGenerateMusic?key=${this.apiClient.getApiKey()}`, a = () => {}, o = new Promise((e) => {
			a = e;
		}), s = e.callbacks, c = function() {
			a({});
		}, l = this.apiClient, u = {
			onopen: c,
			onmessage: (e) => {
				C5(l, s.onmessage, e);
			},
			onerror: s?.onerror ?? function(e) {},
			onclose: s?.onclose ?? function(e) {}
		}, d = this.webSocketFactory.create(i, E5(r), u);
		d.connect(), await o;
		let f = { setup: { model: P(this.apiClient, e.model) } };
		return d.send(JSON.stringify(f)), new T5(d, this.apiClient);
	}
}, T5 = class {
	constructor(e, t) {
		this.conn = e, this.apiClient = t;
	}
	async setWeightedPrompts(e) {
		if (!e.weightedPrompts || Object.keys(e.weightedPrompts).length === 0) throw Error("Weighted prompts must be set and contain at least one entry.");
		let t = _4(e);
		this.conn.send(JSON.stringify({ clientContent: t }));
	}
	async setMusicGenerationConfig(e) {
		e.musicGenerationConfig ||= {};
		let t = g4(e);
		this.conn.send(JSON.stringify(t));
	}
	sendPlaybackControl(e) {
		let t = { playbackControl: e };
		this.conn.send(JSON.stringify(t));
	}
	play() {
		this.sendPlaybackControl(ta.PLAY);
	}
	pause() {
		this.sendPlaybackControl(ta.PAUSE);
	}
	stop() {
		this.sendPlaybackControl(ta.STOP);
	}
	resetContext() {
		this.sendPlaybackControl(ta.RESET_CONTEXT);
	}
	close() {
		this.conn.close();
	}
};
function E5(e) {
	let t = {};
	return e.forEach((e, n) => {
		t[n] = e;
	}), t;
}
function e7(e) {
	let t = new Headers();
	for (let [n, r] of Object.entries(e)) t.append(n, r);
	return t;
}
var t7 = "FunctionResponse request must have an `id` field from the response of a ToolCall.FunctionalCalls in Google AI.";
async function n7(e, t, n) {
	let r = new io(), i;
	i = n.data instanceof Blob ? await n.data.text() : n.data instanceof ArrayBuffer ? new TextDecoder().decode(n.data) : n.data;
	let a = JSON.parse(i);
	if (e.isVertexAI()) {
		let e = b4(a);
		Object.assign(r, e);
	} else Object.assign(r, a);
	t(r);
}
var r7 = class {
	constructor(e, t, n) {
		this.apiClient = e, this.auth = t, this.webSocketFactory = n, this.music = new w5(this.apiClient, this.auth, this.webSocketFactory);
	}
	async connect(e) {
		if (e.config && e.config.httpOptions) throw Error("The Live module does not support httpOptions at request-level in LiveConnectConfig yet. Please use the client-level httpOptions configuration instead.");
		let t = this.apiClient.getWebsocketBaseUrl(), n = this.apiClient.getApiVersion(), r, i = this.apiClient.getHeaders();
		e.config && e.config.tools && v5(e.config.tools) && y5(i);
		let a = s7(i);
		if (this.apiClient.isVertexAI()) {
			let e = this.apiClient.getProject(), i = this.apiClient.getLocation(), o = this.apiClient.getApiKey(), s = !!e && !!i || !!o;
			this.apiClient.getCustomBaseUrl() && !s ? r = t : (r = `${t}/ws/google.cloud.aiplatform.${n}.LlmBidiService/BidiGenerateContent`, await this.auth.addAuthHeaders(a, r));
		} else {
			let e = this.apiClient.getApiKey(), i = "BidiGenerateContent", a = "key";
			e?.startsWith("auth_tokens/") && (console.warn("Warning: Ephemeral token support is experimental and may change in future versions."), n !== "v1alpha" && console.warn("Warning: The SDK's ephemeral token support is in v1alpha only. Please use const ai = new GoogleGenAI({apiKey: token.name, httpOptions: { apiVersion: 'v1alpha' }}); before session connection."), i = "BidiGenerateContentConstrained", a = "access_token"), r = `${t}/ws/google.ai.generativelanguage.${n}.GenerativeService.${i}?${a}=${e}`;
		}
		let o = () => {}, s = () => {}, c = new Promise((e, t) => {
			o = e, s = t;
		});
		c.catch(() => {});
		let l = e.callbacks, u = function() {
			var e;
			(e = l?.onopen) == null || e.call(l), o({});
		}, d = this.apiClient, f = !1, p = [], m = () => {}, h = () => {}, g = new Promise((e, t) => {
			m = e, h = t;
		});
		g.catch(() => {});
		let _ = (e) => {
			s(e), h(e);
		}, v = {
			onopen: u,
			onmessage: (e) => {
				n7(d, (e) => {
					e.setupComplete && !T.setupComplete && (T.setupComplete = e.setupComplete, m({})), f ? l.onmessage(e) : p.push(e);
				}, e);
			},
			onerror: (e) => {
				var t;
				try {
					(t = l?.onerror) == null || t.call(l, e);
				} finally {
					_(/* @__PURE__ */ Error(`Live connection failed before setup completed: ${e?.message || "WebSocket error"}`));
				}
			},
			onclose: (e) => {
				var t;
				try {
					(t = l?.onclose) == null || t.call(l, e);
				} finally {
					_(/* @__PURE__ */ Error(`Live connection closed before setup completed (code ${e?.code ?? 1006}): ${e?.reason || "Abnormal closure."}`));
				}
			}
		}, y = this.webSocketFactory.create(r, o7(a), v);
		y.connect(), await c;
		let b = P(this.apiClient, e.model);
		if (this.apiClient.isVertexAI() && b.startsWith("publishers/")) {
			let e = this.apiClient.getProject(), t = this.apiClient.getLocation();
			e && t && (b = `projects/${e}/locations/${t}/` + b);
		}
		let x = {};
		this.apiClient.isVertexAI() && e.config?.responseModalities === void 0 && (e.config === void 0 ? e.config = { responseModalities: [sr.AUDIO] } : e.config.responseModalities = [sr.AUDIO]), e.config?.generationConfig && console.warn("Setting `LiveConnectConfig.generation_config` is deprecated, please set the fields on `LiveConnectConfig` directly. It will be removed in the next major version (not before 7/31/2026).");
		let S = e.config?.tools ?? [], C = [];
		for (let e of S) if (this.isCallableTool(e)) {
			let t = e;
			C.push(await t.tool());
		} else C.push(e);
		C.length > 0 && (e.config.tools = C);
		let w = {
			model: b,
			config: e.config,
			callbacks: e.callbacks
		};
		x = this.apiClient.isVertexAI() ? h4(this.apiClient, w) : m4(this.apiClient, w), delete x.config;
		let T = new a7(y, this.apiClient);
		y.send(JSON.stringify(x));
		try {
			await g;
		} catch (e) {
			throw y.close(), e;
		}
		f = !0;
		for (let e of p) l.onmessage(e);
		return T;
	}
	isCallableTool(e) {
		return "callTool" in e && typeof e.callTool == "function";
	}
}, i7 = { turnComplete: !0 }, a7 = class {
	constructor(e, t) {
		this.conn = e, this.apiClient = t;
	}
	tLiveClientContent(e, t) {
		if (t.turns !== null && t.turns !== void 0) {
			let n = [];
			try {
				n = I(t.turns), e.isVertexAI() || (n = n.map((e) => _3(e)));
			} catch {
				throw Error(`Failed to parse client content "turns", type: '${typeof t.turns}'`);
			}
			return { clientContent: {
				turns: n,
				turnComplete: t.turnComplete
			} };
		}
		return { clientContent: { turnComplete: t.turnComplete } };
	}
	tLiveClienttToolResponse(e, t) {
		let n = [];
		if (t.functionResponses == null || (n = Array.isArray(t.functionResponses) ? t.functionResponses : [t.functionResponses]).length === 0) throw Error("functionResponses is required.");
		for (let t of n) {
			if (typeof t != "object" || !t || !("name" in t) || !("response" in t)) throw Error(`Could not parse function response, type '${typeof t}'.`);
			if (!e.isVertexAI() && !("id" in t)) throw Error(t7);
		}
		return { toolResponse: { functionResponses: n } };
	}
	sendClientContent(e) {
		e = Object.assign(Object.assign({}, i7), e);
		let t = this.tLiveClientContent(this.apiClient, e);
		this.conn.send(JSON.stringify(t));
	}
	sendRealtimeInput(e) {
		let t = {};
		t = this.apiClient.isVertexAI() ? { realtimeInput: y4(e) } : { realtimeInput: v4(e) }, this.conn.send(JSON.stringify(t));
	}
	sendToolResponse(e) {
		if (e.functionResponses == null) throw Error("Tool response parameters are required.");
		let t = this.tLiveClienttToolResponse(this.apiClient, e);
		this.conn.send(JSON.stringify(t));
	}
	sendContextUpdate(e) {
		let t = {};
		t = this.apiClient.isVertexAI() ? { contextUpdate: l4(e) } : { contextUpdate: c4(e) }, this.conn.send(JSON.stringify(t));
	}
	close() {
		this.conn.close();
	}
};
function o7(e) {
	let t = {};
	return e.forEach((e, n) => {
		t[n] = e;
	}), t;
}
function s7(e) {
	let t = new Headers();
	for (let [n, r] of Object.entries(e)) t.append(n, r);
	return t;
}
var c7 = 10;
function l7(e) {
	if (e?.automaticFunctionCalling?.disable) return !0;
	let t = !1;
	for (let n of e?.tools ?? []) if (u7(n)) {
		t = !0;
		break;
	}
	if (!t) return !0;
	let n = e?.automaticFunctionCalling?.maximumRemoteCalls;
	return n && (n < 0 || !Number.isInteger(n)) || n == 0 ? (console.warn("Invalid maximumRemoteCalls value provided for automatic function calling. Disabled automatic function calling. Please provide a valid integer value greater than 0. maximumRemoteCalls provided:", n), !0) : !1;
}
function u7(e) {
	return "callTool" in e && typeof e.callTool == "function";
}
function d7(e) {
	return (e.config?.tools)?.some((e) => u7(e)) ?? !1;
}
function f7(e) {
	let t = [];
	return e?.config?.tools && e.config.tools.forEach((e, n) => {
		if (u7(e)) return;
		let r = e;
		r.functionDeclarations && r.functionDeclarations.length > 0 && t.push(n);
	}), t;
}
function p7(e) {
	return !e?.automaticFunctionCalling?.ignoreCallHistory;
}
function m7(e, t = !0) {
	return !e || e.automaticContinuation === void 0 || e.automaticContinuation === null ? t : !!e.automaticContinuation;
}
function h7(e) {
	return e === void 0 || e === wn.CONTINUATION;
}
function g7(e, t, n, r = !1) {
	return e && !r && !!t && h7(n);
}
var _7 = 3;
function v7(e, t, n) {
	let r = e.candidates?.[0];
	r?.finishReason !== void 0 && g7(t, n, r.finishReason) && (r.finishReason = void 0);
}
function y7(e, t) {
	return !!t?.abortSignal?.aborted || e instanceof Error && e.name === "AbortError";
}
var b7 = class {
	constructor(e) {
		this.config = e, this.reconnectsWithoutProgress = 0, this.hop = x7(void 0), this.enableContinuation = m7(e, !0);
	}
	startHop() {
		return this.hop = x7(this.resumeToken), C7(this.config, this.resumeToken);
	}
	observe(e) {
		let t = this.hop;
		if (t.receivedAnyChunk = !0, e.promptFeedback !== void 0 && e.promptFeedback !== null && (t.hasPromptFeedback = !0), e.usageMetadata) {
			if (this.accumulatedUsageAcrossHops) {
				let n = i9(this.accumulatedUsageAcrossHops, e.usageMetadata);
				e = Object.assign(new aa(), e, { usageMetadata: n }), t.usage = n;
			} else r9(e.usageMetadata), t.usage = e.usageMetadata;
		}
		let n = e.candidates?.[0];
		return n && (n.content?.parts && n.content.parts.length > 0 && (t.hasYieldedContent = !0), n.finishReason !== void 0 && (t.finishReason = n.finishReason), n.continuationToken ? t.token = n.continuationToken : n.finishReason !== void 0 && !h7(n.finishReason) && (t.token = void 0), v7(e, this.enableContinuation, t.token)), e;
	}
	endHop(e) {
		let t = this.hop;
		if (t.usage && (this.accumulatedUsageAcrossHops = t.usage), e && (y7(e.error, this.config) || e.error instanceof ad && !t.receivedAnyChunk)) throw e.error;
		let n = t.hasYieldedContent || !!t.token && t.token !== t.startToken;
		if (e ? this.lastError = e : n && (this.lastError = void 0), [this.resumeToken, this.reconnectsWithoutProgress] = this.nextResumeToken(), g7(this.enableContinuation, this.resumeToken, t.finishReason, t.hasPromptFeedback)) return !0;
		if (e) throw e.error;
		if (t.finishReason === void 0 && !t.hasPromptFeedback && this.lastError) throw this.lastError.error;
		return !1;
	}
	nextResumeToken() {
		let e = this.hop, t = this.reconnectsWithoutProgress;
		return e.finishReason !== void 0 || e.hasPromptFeedback ? e.finishReason === wn.CONTINUATION && !e.hasPromptFeedback && e.token && e.token !== e.startToken ? [e.token, 0] : [void 0, 0] : e.token && e.token !== e.startToken ? [e.token, 0] : e.hasYieldedContent || t >= _7 ? [void 0, t] : [e.startToken, t + 1];
	}
};
function x7(e) {
	return {
		startToken: e,
		hasPromptFeedback: !1,
		hasYieldedContent: !1,
		receivedAnyChunk: !1
	};
}
function S7(e) {
	let t = e?.candidates?.[0];
	if (t?.continuationToken && h7(t.finishReason)) return t.continuationToken;
}
function C7(e, t, n = !1) {
	let r = e?.automaticContinuation !== void 0 && e?.automaticContinuation !== null, i = n && r;
	if (!t && !i) return e;
	if (!e) return t ? { continuationToken: t } : void 0;
	let a = Object.assign({}, e);
	return t && (a.continuationToken = t), i && delete a.automaticContinuation, a;
}
function w7(e, t) {
	let n = /* @__PURE__ */ new Map(), r = [];
	for (let i of [...e, ...t]) {
		let e = i.modality;
		n.has(e) || (n.set(e, 0), r.push(e)), n.set(e, (n.get(e) ?? 0) + (i.tokenCount ?? 0));
	}
	return r.map((e) => ({
		modality: e,
		tokenCount: n.get(e) ?? 0
	}));
}
function T7(e, t) {
	let n = /* @__PURE__ */ new Map(), r = [];
	for (let i of [...e, ...t]) {
		let e = i.category;
		n.has(e) || r.push(e), n.set(e, i);
	}
	return r.map((e) => n.get(e));
}
function E7(e) {
	if (typeof e != "object" || !e || Array.isArray(e) || e instanceof na) return !1;
	let t = Object.getPrototypeOf(e);
	return t === null || t === Object.prototype || e instanceof aa || e instanceof ia || e instanceof ra;
}
function e9(e, t) {
	return e.endsWith("TokensDetails") ? !0 : t.length > 0 && typeof t[0] == "object" && t[0] !== null && "modality" in t[0];
}
function t9(e, t) {
	if (e.length === 0) return t;
	if (t.length === 0) return e.map((e) => o9(e, {}, !0, !1));
	let n = [], r = Math.min(e.length, t.length);
	for (let i = 0; i < r; i++) n.push(o9(e[i], t[i], !0, !1));
	return e.length > r && n.push(...e.slice(r)), t.length > r && n.push(...t.slice(r)), n;
}
function n9(e) {
	if (e) return e._initialPromptTokenCount ?? e.promptTokenCount;
}
function r9(e, t) {
	let n = t ?? n9(e);
	return n !== void 0 && Object.defineProperty(e, "_initialPromptTokenCount", {
		value: n,
		enumerable: !1,
		configurable: !0,
		writable: !0
	}), !(e instanceof ra) && !Object.prototype.hasOwnProperty.call(e, "initialPromptTokenCount") && Object.defineProperty(e, "initialPromptTokenCount", {
		get() {
			return n9(this);
		},
		enumerable: !1,
		configurable: !0
	}), e;
}
function i9(e, t) {
	if (!t) return e && r9(e);
	if (!e) return r9(t);
	let n = n9(e) ?? n9(t);
	return r9(o9(e, t, !1, !0), n);
}
function a9(e, t) {
	let n = t.groundingMetadata, r = n?.groundingSupports;
	if (!Array.isArray(r) || r.length === 0) return t;
	let i = e.content, a = Array.isArray(i?.parts) ? i.parts.length : 0, o = e.groundingMetadata, s = Array.isArray(o?.groundingChunks) ? o.groundingChunks.length : 0;
	if (a === 0 && s === 0) return t;
	let c = r.map((e) => {
		if (!e || typeof e != "object") return e;
		let t = Object.assign({}, e);
		return s > 0 && Array.isArray(e.groundingChunkIndices) && e.groundingChunkIndices.length > 0 && (t.groundingChunkIndices = e.groundingChunkIndices.map((e) => e + s)), a > 0 && e.segment && typeof e.segment == "object" && (t.segment = Object.assign(Object.assign({}, e.segment), { partIndex: (e.segment.partIndex ?? 0) + a })), t;
	});
	return Object.assign(Object.assign({}, t), { groundingMetadata: Object.assign(Object.assign({}, n), { groundingSupports: c }) });
}
function o9(e, t, n = !1, r = !1) {
	n && (t = a9(e, t));
	let i = {}, a = /* @__PURE__ */ new Set([...Object.keys(e), ...Object.keys(t)]);
	for (let o of a) {
		let a = e[o], s = t[o];
		if (n && (o === "continuationToken" || o === "finishReason" || o === "finishMessage")) s !== void 0 && (i[o] = s);
		else if (!n && !r && o === "candidates" && Array.isArray(a)) i[o] = t9(a, Array.isArray(s) ? s : []);
		else if (o === "usageMetadata") {
			let e = i9(a, s);
			e !== void 0 && (i[o] = e);
		} else s == null ? a !== void 0 && (i[o] = a) : i[o] = a == null ? s : typeof a == "number" && typeof s == "number" && (r || o === "tokenCount" || o.endsWith("TokenCount") || o.endsWith("Count") || o.endsWith("Sum")) ? a + s : Array.isArray(a) && Array.isArray(s) ? e9(o, a) || e9(o, s) ? w7(a, s) : o === "safetyRatings" ? T7(a, s) : [...a, ...s] : E7(a) && E7(s) ? o9(a, s, !1, o === "usageMetadata" || r) : s;
	}
	return i;
}
function s9(e) {
	if (e.length === 0) return new aa();
	if (e.length === 1) return e[0].usageMetadata && r9(e[0].usageMetadata), e[0];
	let t = e[0];
	for (let n = 1; n < e.length; n++) t = o9(t, e[n], !1, !1);
	let n = new aa();
	return Object.assign(n, t), n;
}
var c9 = class e extends st {
	constructor(t) {
		super(), this.apiClient = t, this.embedContent = async (e) => {
			if (!this.apiClient.isVertexAI()) {
				let t = _s(e.model) ? I(e.contents) : e.contents;
				return await this.embedContentInternal({
					model: e.model,
					contents: t,
					config: e.config
				});
			}
			if (hs(e.model)) {
				let t = vs(e.model, e.contents);
				if (t.length > 1) {
					if (gs(e.model)) throw Error("The embedContent API for this model only supports one content at a time.");
					let n = {
						model: e.model,
						batchContents: t,
						embeddingApiType: ri.BATCH_EMBED_CONTENTS,
						config: e.config
					};
					return await this.embedContentInternal(n);
				}
				let n = {
					model: e.model,
					content: t[0],
					embeddingApiType: ri.EMBED_CONTENT,
					config: e.config
				};
				return await this.embedContentInternal(n);
			}
			{
				let t = {
					model: e.model,
					contents: e.contents,
					embeddingApiType: ri.PREDICT,
					config: e.config
				};
				return await this.embedContentInternal(t);
			}
		}, this.generateContent = async (e) => {
			let t = await this.processParamsMaybeAddMcpUsage(e);
			if (this.maybeMoveToResponseJsonSchema(e), !d7(e) || l7(e.config)) return m7(e.config, !0) ? await this.generateContentWithContinuation(t) : await this.generateContentInternal(t);
			let n = f7(e);
			if (n.length > 0) {
				let e = n.map((e) => `tools[${e}]`).join(", ");
				throw Error(`Automatic function calling with CallableTools (or MCP objects) and basic FunctionDeclarations is not yet supported. Incompatible tools found at ${e}.`);
			}
			let r, i, a = I(t.contents), o = t.config?.automaticFunctionCalling?.maximumRemoteCalls ?? c7, s = 0;
			for (; s < o && (r = await this.generateContentWithContinuation(t)).functionCalls && r.functionCalls.length !== 0;) {
				let n = r.candidates[0].content, o = [];
				for (let t of e.config?.tools ?? []) if (u7(t)) {
					let e = await t.callTool(r.functionCalls);
					o.push(...e);
				}
				s++, i = {
					role: "user",
					parts: o
				}, t.contents = I(t.contents), t.contents.push(n), t.contents.push(i), p7(t.config) && (a.push(n), a.push(i));
			}
			return p7(t.config) && (r.automaticFunctionCallingHistory = a), r;
		}, this.generateContentStream = async (e) => {
			if (this.maybeMoveToResponseJsonSchema(e), l7(e.config)) {
				let t = await this.processParamsMaybeAddMcpUsage(e);
				return m7(e.config, !0) ? await this.generateContentStreamWithContinuation(t) : await this.generateContentStreamInternal(t);
			}
			let t = f7(e);
			if (t.length > 0) {
				let e = t.map((e) => `tools[${e}]`).join(", ");
				throw Error(`Incompatible tools found at ${e}. Automatic function calling with CallableTools (or MCP objects) and basic FunctionDeclarations" is not yet supported.`);
			}
			let n = e?.config?.toolConfig?.functionCallingConfig?.streamFunctionCallArguments, r = e?.config?.automaticFunctionCalling?.disable;
			if (n && !r) throw Error("Running in streaming mode with 'streamFunctionCallArguments' enabled, this feature is not compatible with automatic function calling (AFC). Please set 'config.automaticFunctionCalling.disable' to true to disable AFC or leave 'config.toolConfig.functionCallingConfig.streamFunctionCallArguments' to be undefined or set to false to disable streaming function call arguments feature.");
			return await this.processAfcStream(e);
		}, this.generateImages = async (t) => (e.loggedGenerateImagesWarning || (e.loggedGenerateImagesWarning = !0, console.warn("The generateImages method is deprecated and will be removed in the next major release (not before Jan. 1 2027). Please use the generateContent method with image models instead. See https://aistudio.google.com/docs/deprecations#imagen-models and https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/capabilities/image-generation#generate-images")), await this.generateImagesInternal(t).then((e) => {
			let t, n = [];
			if (e?.generatedImages) for (let r of e.generatedImages) r && r?.safetyAttributes && r?.safetyAttributes?.contentType === "Positive Prompt" ? t = r?.safetyAttributes : n.push(r);
			return t ? {
				generatedImages: n,
				positivePromptSafetyAttributes: t,
				sdkHttpResponse: e.sdkHttpResponse
			} : {
				generatedImages: n,
				sdkHttpResponse: e.sdkHttpResponse
			};
		})), this.list = async (e) => {
			let t = { config: Object.assign(Object.assign({}, { queryBase: !0 }), e?.config) };
			if (this.apiClient.isVertexAI() && !t.config.queryBase) {
				if (t.config?.filter) throw Error("Filtering tuned models list is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
				t.config.filter = "labels.tune-type:*";
			}
			return new hl(ml.PAGED_ITEM_MODELS, (e) => this.listInternal(e), await this.listInternal(t), t);
		}, this.editImage = async (t) => {
			e.loggedEditImageWarning || (e.loggedEditImageWarning = !0, console.warn("The editImage method is deprecated and will be removed in the next major release (not before Jan. 1 2027). Please use the generateContent method with image models instead. See https://aistudio.google.com/docs/deprecations#imagen-models and https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/capabilities/gemini-edit-images#edit-an-image"));
			let n = {
				model: t.model,
				prompt: t.prompt,
				referenceImages: [],
				config: t.config
			};
			return t.referenceImages && t.referenceImages && (n.referenceImages = t.referenceImages.map((e) => e.toReferenceImageAPI())), await this.editImageInternal(n);
		}, this.upscaleImage = async (e) => {
			let t = {
				numberOfImages: 1,
				mode: "upscale"
			};
			e.config && (t = Object.assign(Object.assign({}, t), e.config));
			let n = {
				model: e.model,
				image: e.image,
				upscaleFactor: e.upscaleFactor,
				config: t
			};
			return await this.upscaleImageInternal(n);
		}, this.generateVideos = async (t) => {
			if ((t.prompt || t.image || t.video) && t.source) throw Error("Source and prompt/image/video are mutually exclusive. Please only use source.");
			return (t.prompt || t.image || t.video) && (e.loggedGenerateVideosWarning || (e.loggedGenerateVideosWarning = !0, console.warn("The generateVideos method with prompt/image/video arguments is deprecated and will be removed in a future major release (not before 2026-07-31). Please use the source argument instead."))), this.apiClient.isVertexAI() || (t.video?.uri && t.video?.videoBytes ? t.video = {
				uri: t.video.uri,
				mimeType: t.video.mimeType
			} : t.source?.video?.uri && t.source?.video?.videoBytes && (t.source.video = {
				uri: t.source.video.uri,
				mimeType: t.source.video.mimeType
			})), await this.generateVideosInternal(t);
		};
	}
	async generateContentWithContinuation(e) {
		let t = m7(e.config, !0), n, r = [];
		for (; r.length === 0 || t && n;) {
			let t = C7(e.config, n), i = t === e.config ? e : Object.assign(Object.assign({}, e), { config: t }), a = await this.generateContentInternal(i);
			r.push(a), n = S7(a);
		}
		return s9(r);
	}
	async generateContentStreamWithContinuation(e) {
		let t = new b7(e.config);
		t.startHop();
		let n = await this.generateContentStreamInternal(e);
		return (function(e, n, r) {
			return E(this, arguments, function* () {
				var i, a, o, s;
				let c = async () => r;
				for (;;) {
					let r;
					try {
						try {
							for (var l = !0, u = (a = void 0, D(yield T(c()))), d; d = yield T(u.next()), !(i = d.done); l = !0) {
								s = d.value, l = !1;
								let e = s;
								yield yield T(t.observe(e));
							}
						} catch (e) {
							a = { error: e };
						} finally {
							try {
								!l && !i && (o = u.return) && (yield T(o.call(u)));
							} finally {
								if (a) throw a.error;
							}
						}
					} catch (e) {
						r = { error: e };
					}
					if (!t.endHop(r)) return yield T(void 0);
					let f = Object.assign(Object.assign({}, n), { config: t.startHop() });
					c = () => e.generateContentStreamInternal(f);
				}
			});
		})(this, e, n);
	}
	maybeMoveToResponseJsonSchema(e) {
		e.config && e.config.responseSchema && (e.config.responseJsonSchema || Object.keys(e.config.responseSchema).includes("$schema") && (e.config.responseJsonSchema = e.config.responseSchema, delete e.config.responseSchema));
	}
	async processParamsMaybeAddMcpUsage(e) {
		let t = e.config?.tools;
		if (!t) return e;
		let n = await Promise.all(t.map(async (e) => u7(e) ? await e.tool() : e)), r = {
			model: e.model,
			contents: e.contents,
			config: Object.assign(Object.assign({}, e.config), { tools: n })
		};
		if (r.config.tools = n, e.config && e.config.tools && v5(e.config.tools)) {
			let t = e.config.httpOptions?.headers ?? {}, n = Object.assign({}, t);
			Object.keys(n).length === 0 && (n = this.apiClient.getDefaultHeaders()), y5(n), r.config.httpOptions = Object.assign(Object.assign({}, e.config.httpOptions), { headers: n });
		}
		return r;
	}
	async initAfcToolsMap(e) {
		let t = /* @__PURE__ */ new Map();
		for (let n of e.config?.tools ?? []) if (u7(n)) {
			let e = n, r = await e.tool();
			for (let n of r.functionDeclarations ?? []) {
				if (!n.name) throw Error("Function declaration name is required.");
				if (t.has(n.name)) throw Error(`Duplicate tool declaration name: ${n.name}`);
				t.set(n.name, e);
			}
		}
		return t;
	}
	async processAfcStream(e) {
		let t = e.config?.automaticFunctionCalling?.maximumRemoteCalls ?? c7, n = !1, r = 0, i = await this.initAfcToolsMap(e);
		return (function(e, i, a) {
			return E(this, arguments, function* () {
				for (var o, s, c, l; r < t;) {
					n &&= (r++, !1);
					let p = yield T(e.processParamsMaybeAddMcpUsage(a)), m = yield T(e.generateContentStreamWithContinuation(p)), h = [], g = [];
					try {
						for (var u = !0, d = (s = void 0, D(m)), f; f = yield T(d.next()), !(o = f.done); u = !0) {
							l = f.value, u = !1;
							let e = l;
							if (yield yield T(e), e.candidates && e.candidates[0]?.content) {
								g.push(e.candidates[0].content);
								for (let n of e.candidates[0].content.parts ?? []) if (r < t && n.functionCall) {
									if (!n.functionCall.name) throw Error("Function call name was not returned by the model.");
									if (i.has(n.functionCall.name)) {
										let e = yield T(i.get(n.functionCall.name).callTool([n.functionCall]));
										h.push(...e);
									} else throw Error(`Automatic function calling was requested, but not all the tools the model used implement the CallableTool interface. Available tools: ${i.keys()}, missing tool: ${n.functionCall.name}`);
								}
							}
						}
					} catch (e) {
						s = { error: e };
					} finally {
						try {
							!u && !o && (c = d.return) && (yield T(c.call(d)));
						} finally {
							if (s) throw s.error;
						}
					}
					if (h.length > 0) {
						n = !0;
						let e = new aa();
						e.candidates = [{ content: {
							role: "user",
							parts: h
						} }], yield yield T(e);
						let t = [];
						t.push(...g), t.push({
							role: "user",
							parts: h
						}), a.contents = I(a.contents).concat(t);
					} else break;
				}
			});
		})(this, i, e);
	}
	async generateContentInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = v6(this.apiClient, e);
			return t = j("{model}:generateContent", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = b6(e), n = new aa();
				return Object.assign(n, t), n;
			});
		}
		{
			let r = _6(this.apiClient, e);
			return t = j("{model}:generateContent", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = y6(e), n = new aa();
				return Object.assign(n, t), n;
			});
		}
	}
	async generateContentStreamInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = v6(this.apiClient, e);
			return t = j("{model}:streamGenerateContent?alt=sse", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.requestStream({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then(function(t) {
				return E(this, arguments, function* () {
					var n, r, i, a;
					try {
						for (var o = !0, s = D(t), c; c = yield T(s.next()), !(n = c.done); o = !0) {
							a = c.value, o = !1;
							let t = a, n = b6(yield T(t.json()), e);
							n.sdkHttpResponse = { headers: t.headers };
							let r = new aa();
							Object.assign(r, n), yield yield T(r);
						}
					} catch (e) {
						r = { error: e };
					} finally {
						try {
							!o && !n && (i = s.return) && (yield T(i.call(s)));
						} finally {
							if (r) throw r.error;
						}
					}
				});
			});
		}
		{
			let r = _6(this.apiClient, e);
			return t = j("{model}:streamGenerateContent?alt=sse", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.requestStream({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then(function(t) {
				return E(this, arguments, function* () {
					var n, r, i, a;
					try {
						for (var o = !0, s = D(t), c; c = yield T(s.next()), !(n = c.done); o = !0) {
							a = c.value, o = !1;
							let t = a, n = y6(yield T(t.json()), e);
							n.sdkHttpResponse = { headers: t.headers };
							let r = new aa();
							Object.assign(r, n), yield yield T(r);
						}
					} catch (e) {
						r = { error: e };
					} finally {
						try {
							!o && !n && (i = s.return) && (yield T(i.call(s)));
						} finally {
							if (r) throw r.error;
						}
					}
				});
			});
		}
	}
	async embedContentInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = l6(this.apiClient, e, e), i = "{model}:predict";
			return e.embeddingApiType === ri.BATCH_EMBED_CONTENTS ? i = "{model}:batchEmbedContents" : e.embeddingApiType === ri.EMBED_CONTENT && (i = "{model}:embedContent"), t = j(i, r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((t) => {
				let n = d6(t, e), r = new oa();
				return Object.assign(r, n), r;
			});
		}
		{
			let r = c6(this.apiClient, e);
			return t = j("{model}:batchEmbedContents", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = u6(e), n = new oa();
				return Object.assign(n, t), n;
			});
		}
	}
	async generateImagesInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = S6(this.apiClient, e);
			return t = j("{model}:predict", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = C6(e), n = new sa();
				return Object.assign(n, t), n;
			});
		}
		throw Error("This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).");
	}
	async editImageInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = i6(this.apiClient, e);
			return t = j("{model}:predict", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = a6(e), n = new ca();
				return Object.assign(n, t), n;
			});
		}
		throw Error("This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).");
	}
	async upscaleImageInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = T8(this.apiClient, e);
			return t = j("{model}:predict", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = E8(e), n = new la();
				return Object.assign(n, t), n;
			});
		}
		throw Error("This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).");
	}
	async recontextImage(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = e8(this.apiClient, e);
			return t = j("{model}:predict", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => {
				let t = t8(e), n = new ua();
				return Object.assign(n, t), n;
			});
		}
		throw Error("This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).");
	}
	async segmentImage(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = c8(this.apiClient, e);
			return t = j("{model}:predict", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => {
				let t = l8(e), n = new da();
				return Object.assign(n, t), n;
			});
		}
		throw Error("This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).");
	}
	async get(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = ob(this.apiClient, e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => Sb(e));
		}
		{
			let r = ab(this.apiClient, e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => xb(e));
		}
	}
	async listInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = gb(this.apiClient, e);
			return t = j("{models_url}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = vb(e), n = new fa();
				return Object.assign(n, t), n;
			});
		}
		{
			let r = hb(this.apiClient, e);
			return t = j("{models_url}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = _b(e), n = new fa();
				return Object.assign(n, t), n;
			});
		}
	}
	async update(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = C8(this.apiClient, e);
			return t = j("{model}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "PATCH",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => Sb(e));
		}
		{
			let r = S8(this.apiClient, e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "PATCH",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => xb(e));
		}
	}
	async delete(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = e6(this.apiClient, e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "DELETE",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = n6(e), n = new pa();
				return Object.assign(n, t), n;
			});
		}
		{
			let r = E3(this.apiClient, e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "DELETE",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = t6(e), n = new pa();
				return Object.assign(n, t), n;
			});
		}
	}
	async countTokens(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = C3(this.apiClient, e);
			return t = j("{model}:countTokens", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = T3(e), n = new ma();
				return Object.assign(n, t), n;
			});
		}
		{
			let r = S3(this.apiClient, e);
			return t = j("{model}:countTokens", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = w3(e), n = new ma();
				return Object.assign(n, t), n;
			});
		}
	}
	async computeTokens(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = p3(this.apiClient, e);
			return t = j("{model}:computeTokens", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = m3(e), n = new ha();
				return Object.assign(n, t), n;
			});
		}
		throw Error("This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).");
	}
	async generateVideosInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = E6(this.apiClient, e);
			return t = j("{model}:predictLongRunning", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => {
				let t = T6(e), n = new ga();
				return Object.assign(n, t), n;
			});
		}
		throw Error("This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).");
	}
};
c9.loggedGenerateImagesWarning = !1, c9.loggedEditImageWarning = !1, c9.loggedGenerateVideosWarning = !1;
var l9 = class extends st {
	constructor(e) {
		super(), this.apiClient = e;
	}
	async getVideosOperation(e) {
		let t = e.operation, n = e.config;
		if (t.name === void 0 || t.name === "") throw Error("Operation name is required.");
		if (this.apiClient.isVertexAI()) {
			let e = t.name.split("/operations/")[0], r;
			n && "httpOptions" in n && (r = n.httpOptions);
			let i = await this.fetchPredictVideosOperationInternal({
				operationName: t.name,
				resourceName: e,
				config: { httpOptions: r }
			});
			return t._fromAPIResponse({
				apiResponse: i,
				_isVertexAI: !0
			});
		}
		{
			let e = await this.getVideosOperationInternal({
				operationName: t.name,
				config: n
			});
			return t._fromAPIResponse({
				apiResponse: e,
				_isVertexAI: !1
			});
		}
	}
	async get(e) {
		let t = e.operation, n = e.config;
		if (t.name === void 0 || t.name === "") throw Error("Operation name is required.");
		if (this.apiClient.isVertexAI()) {
			let e = t.name.split("/operations/")[0], r;
			n && "httpOptions" in n && (r = n.httpOptions);
			let i = await this.fetchPredictVideosOperationInternal({
				operationName: t.name,
				resourceName: e,
				config: { httpOptions: r }
			});
			return t._fromAPIResponse({
				apiResponse: i,
				_isVertexAI: !0
			});
		}
		{
			let e = await this.getVideosOperationInternal({
				operationName: t.name,
				config: n
			});
			return t._fromAPIResponse({
				apiResponse: e,
				_isVertexAI: !1
			});
		}
	}
	async getVideosOperationInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = _t(e);
			return t = j("{operationName}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json());
		}
		{
			let r = gt(e);
			return t = j("{operationName}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json());
		}
	}
	async fetchPredictVideosOperationInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = dt(e);
			return t = j("{resourceName}:fetchPredictOperation", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json());
		}
		throw Error("This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).");
	}
};
function u9(e) {
	let t = {}, n = N(e, ["apiKey"]);
	if (n != null && M(t, ["apiKey"], n), N(e, ["apiKeyConfig"]) !== void 0) throw Error("apiKeyConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["authType"]) !== void 0) throw Error("authType parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["googleServiceAccountConfig"]) !== void 0) throw Error("googleServiceAccountConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["httpBasicAuthConfig"]) !== void 0) throw Error("httpBasicAuthConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["oauthConfig"]) !== void 0) throw Error("oauthConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["oidcConfig"]) !== void 0) throw Error("oidcConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function d9(e) {
	let t = {}, n = N(e, ["parts"]);
	if (n != null) {
		let e = n;
		Array.isArray(e) && (e = e.map((e) => y9(e))), M(t, ["parts"], e);
	}
	let r = N(e, ["role"]);
	return r != null && M(t, ["role"], r), t;
}
function f9(e, t, n) {
	let r = {}, i = N(t, ["expireTime"]);
	n !== void 0 && i != null && M(n, ["expireTime"], i);
	let a = N(t, ["newSessionExpireTime"]);
	n !== void 0 && a != null && M(n, ["newSessionExpireTime"], a);
	let o = N(t, ["uses"]);
	n !== void 0 && o != null && M(n, ["uses"], o);
	let s = N(t, ["liveConnectConstraints"]);
	n !== void 0 && s != null && M(n, ["bidiGenerateContentSetup"], v9(e, s));
	let c = N(t, ["lockAdditionalFields"]);
	return n !== void 0 && c != null && M(n, ["fieldMask"], c), r;
}
function p9(e, t) {
	let n = {}, r = N(t, ["config"]);
	return r != null && M(n, ["config"], f9(e, r, n)), n;
}
function m9(e) {
	let t = {}, n = N(e, ["args"]);
	n != null && M(t, ["args"], n);
	let r = N(e, ["id"]);
	r != null && M(t, ["id"], r);
	let i = N(e, ["name"]);
	if (i != null && M(t, ["name"], i), N(e, ["partialArgs"]) !== void 0) throw Error("partialArgs parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["willContinue"]) !== void 0) throw Error("willContinue parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function h9(e) {
	let t = {}, n = N(e, ["authConfig"]);
	n != null && M(t, ["authConfig"], u9(n));
	let r = N(e, ["enableWidget"]);
	if (r != null && M(t, ["enableWidget"], r), N(e, ["groundingTypes"]) !== void 0) throw Error("groundingTypes parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function g9(e) {
	let t = {};
	if (N(e, ["blockingConfidence"]) !== void 0) throw Error("blockingConfidence parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["excludeDomains"]) !== void 0) throw Error("excludeDomains parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let n = N(e, ["searchTypes"]);
	n != null && M(t, ["searchTypes"], n);
	let r = N(e, ["timeRangeFilter"]);
	return r != null && M(t, ["timeRangeFilter"], r), t;
}
function _9(e, t) {
	let n = {}, r = N(e, ["generationConfig"]);
	t !== void 0 && r != null && M(t, ["setup", "generationConfig"], r);
	let i = N(e, ["responseModalities"]);
	t !== void 0 && i != null && M(t, [
		"setup",
		"generationConfig",
		"responseModalities"
	], i);
	let a = N(e, ["temperature"]);
	t !== void 0 && a != null && M(t, [
		"setup",
		"generationConfig",
		"temperature"
	], a);
	let o = N(e, ["topP"]);
	t !== void 0 && o != null && M(t, [
		"setup",
		"generationConfig",
		"topP"
	], o);
	let s = N(e, ["topK"]);
	t !== void 0 && s != null && M(t, [
		"setup",
		"generationConfig",
		"topK"
	], s);
	let c = N(e, ["maxOutputTokens"]);
	t !== void 0 && c != null && M(t, [
		"setup",
		"generationConfig",
		"maxOutputTokens"
	], c);
	let l = N(e, ["mediaResolution"]);
	t !== void 0 && l != null && M(t, [
		"setup",
		"generationConfig",
		"mediaResolution"
	], l);
	let u = N(e, ["seed"]);
	t !== void 0 && u != null && M(t, [
		"setup",
		"generationConfig",
		"seed"
	], u);
	let d = N(e, ["speechConfig"]);
	t !== void 0 && d != null && M(t, [
		"setup",
		"generationConfig",
		"speechConfig"
	], wo(d));
	let f = N(e, ["thinkingConfig"]);
	t !== void 0 && f != null && M(t, [
		"setup",
		"generationConfig",
		"thinkingConfig"
	], f);
	let p = N(e, ["enableAffectiveDialog"]);
	t !== void 0 && p != null && M(t, [
		"setup",
		"generationConfig",
		"enableAffectiveDialog"
	], p);
	let m = N(e, ["systemInstruction"]);
	t !== void 0 && m != null && M(t, ["setup", "systemInstruction"], d9(F(m)));
	let h = N(e, ["tools"]);
	if (t !== void 0 && h != null) {
		let e = Eo(h);
		Array.isArray(e) && (e = e.map((e) => S9(To(e)))), M(t, ["setup", "tools"], e);
	}
	let g = N(e, ["sessionResumption"]);
	t !== void 0 && g != null && M(t, ["setup", "sessionResumption"], x9(g));
	let _ = N(e, ["inputAudioTranscription"]);
	t !== void 0 && _ != null && M(t, ["setup", "inputAudioTranscription"], _);
	let v = N(e, ["outputAudioTranscription"]);
	t !== void 0 && v != null && M(t, ["setup", "outputAudioTranscription"], v);
	let y = N(e, ["realtimeInputConfig"]);
	t !== void 0 && y != null && M(t, ["setup", "realtimeInputConfig"], y);
	let b = N(e, ["contextWindowCompression"]);
	t !== void 0 && b != null && M(t, ["setup", "contextWindowCompression"], b);
	let x = N(e, ["proactivity"]);
	if (t !== void 0 && x != null && M(t, ["setup", "proactivity"], x), N(e, ["explicitVadSignal"]) !== void 0) throw Error("explicitVadSignal parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let S = N(e, ["avatarConfig"]);
	t !== void 0 && S != null && M(t, ["setup", "avatarConfig"], S);
	let C = N(e, ["safetySettings"]);
	if (t !== void 0 && C != null) {
		let e = C;
		Array.isArray(e) && (e = e.map((e) => b9(e))), M(t, ["setup", "safetySettings"], e);
	}
	let w = N(e, ["translationConfig"]);
	t !== void 0 && w != null && M(t, [
		"setup",
		"generationConfig",
		"translationConfig"
	], w);
	let T = N(e, ["labels"]);
	return t !== void 0 && T != null && M(t, ["setup", "labels"], T), n;
}
function v9(e, t) {
	let n = {}, r = N(t, ["model"]);
	r != null && M(n, ["setup", "model"], P(e, r));
	let i = N(t, ["config"]);
	return i != null && M(n, ["config"], _9(i, n)), n;
}
function y9(e) {
	let t = {}, n = N(e, ["mediaResolution"]);
	n != null && M(t, ["mediaResolution"], n);
	let r = N(e, ["toolCall"]);
	r != null && M(t, ["toolCall"], r);
	let i = N(e, ["toolResponse"]);
	i != null && M(t, ["toolResponse"], i);
	let a = N(e, ["audioTranscription"]);
	a != null && M(t, ["audioTranscription"], a);
	let o = N(e, ["codeExecutionResult"]);
	o != null && M(t, ["codeExecutionResult"], o);
	let s = N(e, ["executableCode"]);
	s != null && M(t, ["executableCode"], s);
	let c = N(e, ["fileData"]);
	c != null && M(t, ["fileData"], c);
	let l = N(e, ["functionCall"]);
	l != null && M(t, ["functionCall"], m9(l));
	let u = N(e, ["functionResponse"]);
	u != null && M(t, ["functionResponse"], u);
	let d = N(e, ["inlineData"]);
	d != null && M(t, ["inlineData"], d);
	let f = N(e, ["text"]);
	f != null && M(t, ["text"], f);
	let p = N(e, ["thought"]);
	p != null && M(t, ["thought"], p);
	let m = N(e, ["thoughtSignature"]);
	m != null && M(t, ["thoughtSignature"], m);
	let h = N(e, ["videoMetadata"]);
	h != null && M(t, ["videoMetadata"], h);
	let g = N(e, ["partMetadata"]);
	g != null && M(t, ["partMetadata"], g);
	let _ = N(e, ["mediaProcessing"]);
	_ != null && M(t, ["mediaProcessing"], _);
	let v = N(e, ["speechMetadata"]);
	v != null && M(t, ["speechMetadata"], v);
	let y = N(e, ["documentMetadata"]);
	y != null && M(t, ["documentMetadata"], y);
	let b = N(e, ["spreadsheetMetadata"]);
	b != null && M(t, ["spreadsheetMetadata"], b);
	let x = N(e, ["audioMetadata"]);
	x != null && M(t, ["audioMetadata"], x);
	let S = N(e, ["imageMetadata"]);
	return S != null && M(t, ["imageMetadata"], S), t;
}
function b9(e) {
	let t = {}, n = N(e, ["category"]);
	if (n != null && M(t, ["category"], n), N(e, ["method"]) !== void 0) throw Error("method parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let r = N(e, ["threshold"]);
	return r != null && M(t, ["threshold"], r), t;
}
function x9(e) {
	let t = {}, n = N(e, ["handle"]);
	if (n != null && M(t, ["handle"], n), N(e, ["transparent"]) !== void 0) throw Error("transparent parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return t;
}
function S9(e) {
	let t = {};
	if (N(e, ["retrieval"]) !== void 0) throw Error("retrieval parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let n = N(e, ["googleMaps"]);
	n != null && M(t, ["googleMaps"], h9(n));
	let r = N(e, ["mcpServers"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["mcpServers"], e);
	}
	let i = N(e, ["codeExecution"]);
	i != null && M(t, ["codeExecution"], i);
	let a = N(e, ["computerUse"]);
	if (a != null && M(t, ["computerUse"], a), N(e, ["enterpriseWebSearch"]) !== void 0) throw Error("enterpriseWebSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["exaAiSearch"]) !== void 0) throw Error("exaAiSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let o = N(e, ["functionDeclarations"]);
	if (o != null) {
		let e = o;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["functionDeclarations"], e);
	}
	let s = N(e, ["googleSearch"]);
	s != null && M(t, ["googleSearch"], g9(s));
	let c = N(e, ["googleSearchRetrieval"]);
	if (c != null && M(t, ["googleSearchRetrieval"], c), N(e, ["parallelAiSearch"]) !== void 0) throw Error("parallelAiSearch parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let l = N(e, ["urlContext"]);
	l != null && M(t, ["urlContext"], l);
	let u = N(e, ["fileSearch"]);
	return u != null && M(t, ["fileSearch"], u), t;
}
function C9(e) {
	let t = [];
	for (let n in e) if (Object.prototype.hasOwnProperty.call(e, n)) {
		let r = e[n];
		if (typeof r == "object" && r && !Array.isArray(r) && Object.keys(r).length > 0) {
			let e = Object.keys(r).map((e) => `${n}.${e}`);
			t.push(...e);
		} else t.push(n);
	}
	return t.join(",");
}
function w9(e, t) {
	let n = null, r = e.bidiGenerateContentSetup;
	if (typeof r == "object" && r && "setup" in r) {
		let t = r.setup;
		typeof t == "object" && t ? (e.bidiGenerateContentSetup = t, n = t) : delete e.bidiGenerateContentSetup;
	} else r !== void 0 && delete e.bidiGenerateContentSetup;
	let i = e.fieldMask;
	if (n) {
		let r = C9(n);
		if (Array.isArray(t?.lockAdditionalFields) && t?.lockAdditionalFields.length === 0) r ? e.fieldMask = r : delete e.fieldMask;
		else if (t?.lockAdditionalFields && t.lockAdditionalFields.length > 0 && i !== null && Array.isArray(i) && i.length > 0) {
			let t = [
				"temperature",
				"topK",
				"topP",
				"maxOutputTokens",
				"responseModalities",
				"seed",
				"speechConfig"
			], n = [];
			i.length > 0 && (n = i.map((e) => t.includes(e) ? `generationConfig.${e}` : e));
			let a = [];
			r && a.push(r), n.length > 0 && a.push(...n), a.length > 0 ? e.fieldMask = a.join(",") : delete e.fieldMask;
		} else delete e.fieldMask;
	} else i !== null && Array.isArray(i) && i.length > 0 ? e.fieldMask = i.join(",") : delete e.fieldMask;
	return e;
}
var T9 = class extends st {
	constructor(e) {
		super(), this.apiClient = e;
	}
	async create(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("The client.tokens.create method is only supported by the Gemini Developer API.");
		{
			let r = p9(this.apiClient, e);
			t = j("auth_tokens", r._url), n = r._query, delete r.config, delete r._url, delete r._query;
			let i = w9(r, e.config);
			return this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(i),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => e);
		}
	}
};
function E9(e) {
	let t = {}, n = N(e, ["name"]);
	n != null && M(t, ["_url", "name"], n);
	let r = N(e, ["config"]);
	return r != null && function(e, t) {
		let n = {}, r = N(e, ["force"]);
		return t !== void 0 && r != null && M(t, ["_query", "force"], r), n;
	}(r, t), t;
}
function eS(e) {
	let t = {}, n = N(e, ["name"]);
	return n != null && M(t, ["_url", "name"], n), t;
}
function tS(e, t) {
	let n = {}, r = N(e, ["pageSize"]);
	t !== void 0 && r != null && M(t, ["_query", "pageSize"], r);
	let i = N(e, ["pageToken"]);
	return t !== void 0 && i != null && M(t, ["_query", "pageToken"], i), n;
}
function nS(e) {
	let t = {}, n = N(e, ["parent"]);
	n != null && M(t, ["_url", "parent"], n);
	let r = N(e, ["config"]);
	return r != null && tS(r, t), t;
}
function rS(e) {
	let t = {}, n = N(e, ["sdkHttpResponse"]);
	n != null && M(t, ["sdkHttpResponse"], n);
	let r = N(e, ["nextPageToken"]);
	r != null && M(t, ["nextPageToken"], r);
	let i = N(e, ["documents"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => e)), M(t, ["documents"], e);
	}
	return t;
}
var iS = class extends st {
	constructor(e) {
		super(), this.apiClient = e, this.list = async (e) => new hl(ml.PAGED_ITEM_DOCUMENTS, (t) => this.listInternal({
			parent: e.parent,
			config: t.config
		}), await this.listInternal(e), e);
	}
	async get(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = eS(e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => e);
		}
	}
	async delete(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = E9(e);
			t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, await this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "DELETE",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			});
		}
	}
	async listInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = nS(e);
			return t = j("{parent}/documents", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => {
				let t = rS(e), n = new Sa();
				return Object.assign(n, t), n;
			});
		}
	}
}, aS = class extends st {
	constructor(e, t = new iS(e)) {
		super(), this.apiClient = e, this.documents = t, this.list = async (e = {}) => new hl(ml.PAGED_ITEM_FILE_SEARCH_STORES, (e) => this.listInternal(e), await this.listInternal(e), e);
	}
	async uploadToFileSearchStore(e) {
		if (this.apiClient.isVertexAI()) throw Error("Gemini Enterprise Agent Platform (previously known as Vertex AI) does not support uploading files to a file search store.");
		return this.apiClient.uploadFileToFileSearchStore(e.fileSearchStoreName, e.file, e.config);
	}
	async downloadMedia(e, t) {
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported in the Gemini Developer client.");
		let n = new URL(e, "http://dummy.com"), r = n.pathname;
		if (r.startsWith("/") && (r = r.slice(1)), !r.includes("/media/")) throw Error(`Invalid uri format: ${e}. Expected to contain /media/`);
		let i = {};
		n.searchParams.forEach((e, t) => {
			i[t] = e;
		}), i.alt = "media";
		let a = Object.assign({}, t?.httpOptions), o = await this.apiClient.request({
			path: r,
			httpMethod: "GET",
			queryParams: i,
			httpOptions: a
		});
		if (o instanceof na) {
			let e = await o.responseInternal.arrayBuffer();
			return new Uint8Array(e);
		}
		throw Error("Unexpected response type from downloadMedia");
	}
	async create(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = cx(this.apiClient, e);
			return t = j("fileSearchStores", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => e);
		}
	}
	async get(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = ux(e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => e);
		}
	}
	async delete(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = lx(e);
			t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, await this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "DELETE",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			});
		}
	}
	async listInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = gx(e);
			return t = j("fileSearchStores", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => {
				let t = _x(e), n = new Ca();
				return Object.assign(n, t), n;
			});
		}
	}
	async uploadToFileSearchStoreInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = yx(e);
			return t = j("upload/{api_version}/{file_search_store_name}:uploadToFileSearchStore", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => {
				let t = bx(e), n = new wa();
				return Object.assign(n, t), n;
			});
		}
	}
	async importFile(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = px(e);
			return t = j("{file_search_store_name}:importFile", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json()).then((e) => {
				let t = fx(e), n = new Ta();
				return Object.assign(n, t), n;
			});
		}
	}
};
function oS(e, t) {
	let n = {}, r = N(e, ["name"]);
	return r != null && M(n, ["_url", "name"], r), n;
}
function sS(e, t) {
	let n = {}, r = N(e, ["name"]);
	return r != null && M(n, ["_url", "name"], r), n;
}
function cS(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	return r != null && M(n, ["sdkHttpResponse"], r), n;
}
function lS(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	return r != null && M(n, ["sdkHttpResponse"], r), n;
}
function uS(e, t) {
	let n = {}, r = N(e, ["parts"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => TS(e))), M(n, ["parts"], e);
	}
	let i = N(e, ["role"]);
	return i != null && M(n, ["role"], i), n;
}
function dS(e, t, n) {
	let r = {};
	if (N(e, ["validationDataset"]) !== void 0) throw Error("validationDataset parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let i = N(e, ["tunedModelDisplayName"]);
	if (t !== void 0 && i != null && M(t, ["displayName"], i), N(e, ["description"]) !== void 0) throw Error("description parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let a = N(e, ["epochCount"]);
	t !== void 0 && a != null && M(t, [
		"tuningTask",
		"hyperparameters",
		"epochCount"
	], a);
	let o = N(e, ["learningRateMultiplier"]);
	if (o != null && M(r, [
		"tuningTask",
		"hyperparameters",
		"learningRateMultiplier"
	], o), N(e, ["exportLastCheckpointOnly"]) !== void 0) throw Error("exportLastCheckpointOnly parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["preTunedModelCheckpointId"]) !== void 0) throw Error("preTunedModelCheckpointId parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["adapterSize"]) !== void 0) throw Error("adapterSize parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["tuningMode"]) !== void 0) throw Error("tuningMode parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["customBaseModel"]) !== void 0) throw Error("customBaseModel parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let s = N(e, ["batchSize"]);
	t !== void 0 && s != null && M(t, [
		"tuningTask",
		"hyperparameters",
		"batchSize"
	], s);
	let c = N(e, ["learningRate"]);
	if (t !== void 0 && c != null && M(t, [
		"tuningTask",
		"hyperparameters",
		"learningRate"
	], c), N(e, ["labels"]) !== void 0) throw Error("labels parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["beta"]) !== void 0) throw Error("beta parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["baseTeacherModel"]) !== void 0) throw Error("baseTeacherModel parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["tunedTeacherModelSource"]) !== void 0) throw Error("tunedTeacherModelSource parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["sftLossWeightMultiplier"]) !== void 0) throw Error("sftLossWeightMultiplier parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["outputUri"]) !== void 0) throw Error("outputUri parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["rewardConfig"]) !== void 0) throw Error("rewardConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["compositeRewardConfig"]) !== void 0) throw Error("compositeRewardConfig parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["samplesPerPrompt"]) !== void 0) throw Error("samplesPerPrompt parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["evaluateInterval"]) !== void 0) throw Error("evaluateInterval parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["checkpointInterval"]) !== void 0) throw Error("checkpointInterval parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["maxOutputTokens"]) !== void 0) throw Error("maxOutputTokens parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["thinkingLevel"]) !== void 0) throw Error("thinkingLevel parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["validationDatasetUri"]) !== void 0) throw Error("validationDatasetUri parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["encryptionSpec"]) !== void 0) throw Error("encryptionSpec parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	return r;
}
function fS(e, t, n) {
	let r = {}, i = N(n, ["config", "method"]);
	if (i === void 0 && (i = "SUPERVISED_FINE_TUNING"), i === "SUPERVISED_FINE_TUNING") {
		let n = N(e, ["validationDataset"]);
		t !== void 0 && n != null && M(t, ["supervisedTuningSpec"], lC(n));
	} else if (i === "PREFERENCE_TUNING") {
		let n = N(e, ["validationDataset"]);
		t !== void 0 && n != null && M(t, ["preferenceOptimizationSpec"], lC(n));
	} else if (i === "DISTILLATION") {
		let n = N(e, ["validationDataset"]);
		t !== void 0 && n != null && M(t, ["distillationSpec"], lC(n));
	} else if (i === "REINFORCEMENT_TUNING") {
		let n = N(e, ["validationDataset"]);
		t !== void 0 && n != null && M(t, ["reinforcementTuningSpec"], lC(n));
	}
	let a = N(e, ["tunedModelDisplayName"]);
	t !== void 0 && a != null && M(t, ["tunedModelDisplayName"], a);
	let o = N(e, ["description"]);
	t !== void 0 && o != null && M(t, ["description"], o);
	let s = N(n, ["config", "method"]);
	if (s === void 0 && (s = "SUPERVISED_FINE_TUNING"), s === "SUPERVISED_FINE_TUNING") {
		let n = N(e, ["epochCount"]);
		t !== void 0 && n != null && M(t, [
			"supervisedTuningSpec",
			"hyperParameters",
			"epochCount"
		], n);
	} else if (s === "PREFERENCE_TUNING") {
		let n = N(e, ["epochCount"]);
		t !== void 0 && n != null && M(t, [
			"preferenceOptimizationSpec",
			"hyperParameters",
			"epochCount"
		], n);
	} else if (s === "DISTILLATION") {
		let n = N(e, ["epochCount"]);
		t !== void 0 && n != null && M(t, [
			"distillationSpec",
			"hyperParameters",
			"epochCount"
		], n);
	} else if (s === "REINFORCEMENT_TUNING") {
		let n = N(e, ["epochCount"]);
		t !== void 0 && n != null && M(t, [
			"reinforcementTuningSpec",
			"hyperParameters",
			"epochCount"
		], n);
	}
	let c = N(n, ["config", "method"]);
	if (c === void 0 && (c = "SUPERVISED_FINE_TUNING"), c === "SUPERVISED_FINE_TUNING") {
		let n = N(e, ["learningRateMultiplier"]);
		t !== void 0 && n != null && M(t, [
			"supervisedTuningSpec",
			"hyperParameters",
			"learningRateMultiplier"
		], n);
	} else if (c === "PREFERENCE_TUNING") {
		let n = N(e, ["learningRateMultiplier"]);
		t !== void 0 && n != null && M(t, [
			"preferenceOptimizationSpec",
			"hyperParameters",
			"learningRateMultiplier"
		], n);
	} else if (c === "DISTILLATION") {
		let n = N(e, ["learningRateMultiplier"]);
		t !== void 0 && n != null && M(t, [
			"distillationSpec",
			"hyperParameters",
			"learningRateMultiplier"
		], n);
	} else if (c === "REINFORCEMENT_TUNING") {
		let n = N(e, ["learningRateMultiplier"]);
		t !== void 0 && n != null && M(t, [
			"reinforcementTuningSpec",
			"hyperParameters",
			"learningRateMultiplier"
		], n);
	}
	let l = N(n, ["config", "method"]);
	if (l === void 0 && (l = "SUPERVISED_FINE_TUNING"), l === "SUPERVISED_FINE_TUNING") {
		let n = N(e, ["exportLastCheckpointOnly"]);
		t !== void 0 && n != null && M(t, ["supervisedTuningSpec", "exportLastCheckpointOnly"], n);
	} else if (l === "PREFERENCE_TUNING") {
		let n = N(e, ["exportLastCheckpointOnly"]);
		t !== void 0 && n != null && M(t, ["preferenceOptimizationSpec", "exportLastCheckpointOnly"], n);
	} else if (l === "DISTILLATION") {
		let n = N(e, ["exportLastCheckpointOnly"]);
		t !== void 0 && n != null && M(t, ["distillationSpec", "exportLastCheckpointOnly"], n);
	}
	let u = N(n, ["config", "method"]);
	if (u === void 0 && (u = "SUPERVISED_FINE_TUNING"), u === "SUPERVISED_FINE_TUNING") {
		let n = N(e, ["adapterSize"]);
		t !== void 0 && n != null && M(t, [
			"supervisedTuningSpec",
			"hyperParameters",
			"adapterSize"
		], n);
	} else if (u === "PREFERENCE_TUNING") {
		let n = N(e, ["adapterSize"]);
		t !== void 0 && n != null && M(t, [
			"preferenceOptimizationSpec",
			"hyperParameters",
			"adapterSize"
		], n);
	} else if (u === "DISTILLATION") {
		let n = N(e, ["adapterSize"]);
		t !== void 0 && n != null && M(t, [
			"distillationSpec",
			"hyperParameters",
			"adapterSize"
		], n);
	} else if (u === "REINFORCEMENT_TUNING") {
		let n = N(e, ["adapterSize"]);
		t !== void 0 && n != null && M(t, [
			"reinforcementTuningSpec",
			"hyperParameters",
			"adapterSize"
		], n);
	}
	let d = N(n, ["config", "method"]);
	if (d === void 0 && (d = "SUPERVISED_FINE_TUNING"), d === "SUPERVISED_FINE_TUNING") {
		let n = N(e, ["tuningMode"]);
		t !== void 0 && n != null && M(t, ["supervisedTuningSpec", "tuningMode"], n);
	} else if (d === "DISTILLATION") {
		let n = N(e, ["tuningMode"]);
		t !== void 0 && n != null && M(t, ["distillationSpec", "tuningMode"], n);
	}
	let f = N(e, ["customBaseModel"]);
	t !== void 0 && f != null && M(t, ["customBaseModel"], f);
	let p = N(n, ["config", "method"]);
	if (p === void 0 && (p = "SUPERVISED_FINE_TUNING"), p === "SUPERVISED_FINE_TUNING") {
		let n = N(e, ["batchSize"]);
		t !== void 0 && n != null && M(t, [
			"supervisedTuningSpec",
			"hyperParameters",
			"batchSize"
		], n);
	} else if (p === "DISTILLATION") {
		let n = N(e, ["batchSize"]);
		t !== void 0 && n != null && M(t, [
			"distillationSpec",
			"hyperParameters",
			"batchSize"
		], n);
	} else if (p === "REINFORCEMENT_TUNING") {
		let n = N(e, ["batchSize"]);
		t !== void 0 && n != null && M(t, [
			"reinforcementTuningSpec",
			"hyperParameters",
			"batchSize"
		], n);
	}
	let m = N(n, ["config", "method"]);
	if (m === void 0 && (m = "SUPERVISED_FINE_TUNING"), m === "SUPERVISED_FINE_TUNING") {
		let n = N(e, ["learningRate"]);
		t !== void 0 && n != null && M(t, [
			"supervisedTuningSpec",
			"hyperParameters",
			"learningRate"
		], n);
	} else if (m === "DISTILLATION") {
		let n = N(e, ["learningRate"]);
		t !== void 0 && n != null && M(t, [
			"distillationSpec",
			"hyperParameters",
			"learningRate"
		], n);
	}
	let h = N(e, ["labels"]);
	t !== void 0 && h != null && M(t, ["labels"], h);
	let g = N(e, ["beta"]);
	t !== void 0 && g != null && M(t, [
		"preferenceOptimizationSpec",
		"hyperParameters",
		"beta"
	], g);
	let _ = N(e, ["baseTeacherModel"]);
	t !== void 0 && _ != null && M(t, ["distillationSpec", "baseTeacherModel"], _);
	let v = N(e, ["tunedTeacherModelSource"]);
	t !== void 0 && v != null && M(t, ["distillationSpec", "tunedTeacherModelSource"], v);
	let y = N(e, ["sftLossWeightMultiplier"]);
	t !== void 0 && y != null && M(t, [
		"distillationSpec",
		"hyperParameters",
		"sftLossWeightMultiplier"
	], y);
	let b = N(e, ["outputUri"]);
	t !== void 0 && b != null && M(t, ["outputUri"], b);
	let x = N(e, ["rewardConfig"]);
	t !== void 0 && x != null && M(t, ["reinforcementTuningSpec", "singleRewardConfig"], x);
	let S = N(e, ["compositeRewardConfig"]);
	t !== void 0 && S != null && M(t, ["reinforcementTuningSpec", "compositeRewardConfig"], S);
	let C = N(e, ["samplesPerPrompt"]);
	t !== void 0 && C != null && M(t, [
		"reinforcementTuningSpec",
		"hyperParameters",
		"samplesPerPrompt"
	], C);
	let w = N(e, ["evaluateInterval"]);
	t !== void 0 && w != null && M(t, [
		"reinforcementTuningSpec",
		"hyperParameters",
		"evaluateInterval"
	], w);
	let T = N(e, ["checkpointInterval"]);
	t !== void 0 && T != null && M(t, [
		"reinforcementTuningSpec",
		"hyperParameters",
		"checkpointInterval"
	], T);
	let E = N(e, ["maxOutputTokens"]);
	t !== void 0 && E != null && M(t, [
		"reinforcementTuningSpec",
		"hyperParameters",
		"maxOutputTokens"
	], E);
	let D = N(e, ["thinkingLevel"]);
	t !== void 0 && D != null && M(t, [
		"reinforcementTuningSpec",
		"hyperParameters",
		"thinkingLevel"
	], D);
	let ee = N(e, ["validationDatasetUri"]);
	t !== void 0 && ee != null && M(t, ["reinforcementTuningSpec", "validationDatasetUri"], ee);
	let te = N(e, ["encryptionSpec"]);
	return t !== void 0 && te != null && M(t, ["encryptionSpec"], te), r;
}
function pS(e, t) {
	let n = {}, r = N(e, ["baseModel"]);
	r != null && M(n, ["baseModel"], r);
	let i = N(e, ["preTunedModel"]);
	i != null && M(n, ["preTunedModel"], i);
	let a = N(e, ["trainingDataset"]);
	a != null && iC(a);
	let o = N(e, ["config"]);
	return o != null && dS(o, n), n;
}
function mS(e, t) {
	let n = {}, r = N(e, ["baseModel"]);
	r != null && M(n, ["baseModel"], r);
	let i = N(e, ["preTunedModel"]);
	i != null && M(n, ["preTunedModel"], i);
	let a = N(e, ["trainingDataset"]);
	a != null && aC(a, n, t);
	let o = N(e, ["config"]);
	return o != null && fS(o, n, t), n;
}
function hS(e, t) {
	let n = {}, r = N(e, ["epochCount"]);
	r != null && M(n, ["epochCount"], r);
	let i = N(e, ["learningRateMultiplier"]);
	i != null && M(n, ["learningRateMultiplier"], i);
	let a = N(e, ["adapterSize"]);
	a != null && M(n, ["adapterSize"], a);
	let o = N(e, ["batchSize"]);
	o != null && M(n, ["batchSize"], o);
	let s = N(e, ["learningRate"]);
	s != null && M(n, ["learningRate"], s);
	let c = N(e, ["generationConfig"]);
	return c != null && M(n, ["generationConfig"], vS(c)), n;
}
function gS(e, t) {
	let n = {}, r = N(e, ["promptDatasetUri"]);
	r != null && M(n, ["promptDatasetUri"], r);
	let i = N(e, ["validationDatasetUri"]);
	i != null && M(n, ["validationDatasetUri"], i);
	let a = N(e, ["baseTeacherModel"]);
	a != null && M(n, ["baseTeacherModel"], a);
	let o = N(e, ["tunedTeacherModelSource"]);
	o != null && M(n, ["tunedTeacherModelSource"], o);
	let s = N(e, ["hyperparameters"]);
	return s != null && M(n, ["hyperparameters"], hS(s)), n;
}
function _S(e, t) {
	let n = {}, r = N(e, ["baseTeacherModel"]);
	r != null && M(n, ["baseTeacherModel"], r);
	let i = N(e, ["hyperParameters"]);
	i != null && M(n, ["hyperParameters"], hS(i));
	let a = N(e, ["pipelineRootDirectory"]);
	a != null && M(n, ["pipelineRootDirectory"], a);
	let o = N(e, ["promptDatasetUri"]);
	o != null && M(n, ["promptDatasetUri"], o);
	let s = N(e, ["studentModel"]);
	s != null && M(n, ["studentModel"], s);
	let c = N(e, ["trainingDatasetUri"]);
	c != null && M(n, ["trainingDatasetUri"], c);
	let l = N(e, ["tunedTeacherModelSource"]);
	l != null && M(n, ["tunedTeacherModelSource"], l);
	let u = N(e, ["tuningMode"]);
	u != null && M(n, ["tuningMode"], u);
	let d = N(e, ["validationDatasetUri"]);
	return d != null && M(n, ["validationDatasetUri"], d), n;
}
function vS(e, t) {
	let n = {}, r = N(e, ["modelConfig"]);
	r != null && M(n, ["modelSelectionConfig"], r);
	let i = N(e, ["responseJsonSchema"]);
	i != null && M(n, ["responseJsonSchema"], So(i));
	let a = N(e, ["audioTranscriptionConfig"]);
	a != null && M(n, ["audioTranscriptionConfig"], a);
	let o = N(e, ["audioTimestamp"]);
	o != null && M(n, ["audioTimestamp"], o);
	let s = N(e, ["candidateCount"]);
	s != null && M(n, ["candidateCount"], s);
	let c = N(e, ["enableAffectiveDialog"]);
	c != null && M(n, ["enableAffectiveDialog"], c);
	let l = N(e, ["frequencyPenalty"]);
	l != null && M(n, ["frequencyPenalty"], l);
	let u = N(e, ["logprobs"]);
	u != null && M(n, ["logprobs"], u);
	let d = N(e, ["maxOutputTokens"]);
	d != null && M(n, ["maxOutputTokens"], d);
	let f = N(e, ["mediaResolution"]);
	f != null && M(n, ["mediaResolution"], f);
	let p = N(e, ["presencePenalty"]);
	p != null && M(n, ["presencePenalty"], p);
	let m = N(e, ["responseFormat"]);
	if (m != null) {
		let e = m;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["responseFormat"], e);
	}
	let h = N(e, ["responseLogprobs"]);
	h != null && M(n, ["responseLogprobs"], h);
	let g = N(e, ["responseMimeType"]);
	g != null && M(n, ["responseMimeType"], g);
	let _ = N(e, ["responseModalities"]);
	_ != null && M(n, ["responseModalities"], _);
	let v = N(e, ["responseSchema"]);
	v != null && M(n, ["responseSchema"], v);
	let y = N(e, ["routingConfig"]);
	y != null && M(n, ["routingConfig"], y);
	let b = N(e, ["seed"]);
	b != null && M(n, ["seed"], b);
	let x = N(e, ["speechConfig"]);
	x != null && M(n, ["speechConfig"], x);
	let S = N(e, ["stopSequences"]);
	S != null && M(n, ["stopSequences"], S);
	let C = N(e, ["temperature"]);
	C != null && M(n, ["temperature"], C);
	let w = N(e, ["thinkingConfig"]);
	w != null && M(n, ["thinkingConfig"], w);
	let T = N(e, ["topK"]);
	T != null && M(n, ["topK"], T);
	let E = N(e, ["topP"]);
	E != null && M(n, ["topP"], E);
	let D = N(e, ["translationConfig"]);
	return D != null && M(n, ["translationConfig"], D), n;
}
function yS(e, t) {
	let n = {}, r = N(e, ["name"]);
	return r != null && M(n, ["_url", "name"], r), n;
}
function bS(e, t) {
	let n = {}, r = N(e, ["name"]);
	return r != null && M(n, ["_url", "name"], r), n;
}
function xS(e, t, n) {
	let r = {}, i = N(e, ["pageSize"]);
	t !== void 0 && i != null && M(t, ["_query", "pageSize"], i);
	let a = N(e, ["pageToken"]);
	t !== void 0 && a != null && M(t, ["_query", "pageToken"], a);
	let o = N(e, ["filter"]);
	return t !== void 0 && o != null && M(t, ["_query", "filter"], o), r;
}
function SS(e, t) {
	let n = {}, r = N(e, ["config"]);
	return r != null && xS(r, n), n;
}
function CS(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["nextPageToken"]);
	i != null && M(n, ["nextPageToken"], i);
	let a = N(e, ["tuningJobs"]);
	if (a != null) {
		let e = a;
		Array.isArray(e) && (e = e.map((e) => sC(e))), M(n, ["tuningJobs"], e);
	}
	return n;
}
function wS(e, t) {
	let n = {};
	if (N(e, ["name"]) !== void 0) throw Error("name parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	if (N(e, ["streamableHttpTransport"]) !== void 0) throw Error("streamableHttpTransport parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return n;
}
function TS(e, t) {
	let n = {}, r = N(e, ["mediaResolution"]);
	r != null && M(n, ["mediaResolution"], r);
	let i = N(e, ["toolCall"]);
	i != null && M(n, ["toolCall"], eC(i));
	let a = N(e, ["toolResponse"]);
	a != null && M(n, ["toolResponse"], tC(a));
	let o = N(e, ["audioTranscription"]);
	o != null && M(n, ["audioTranscription"], o);
	let s = N(e, ["codeExecutionResult"]);
	s != null && M(n, ["codeExecutionResult"], s);
	let c = N(e, ["executableCode"]);
	c != null && M(n, ["executableCode"], c);
	let l = N(e, ["fileData"]);
	l != null && M(n, ["fileData"], l);
	let u = N(e, ["functionCall"]);
	u != null && M(n, ["functionCall"], u);
	let d = N(e, ["functionResponse"]);
	d != null && M(n, ["functionResponse"], d);
	let f = N(e, ["inlineData"]);
	f != null && M(n, ["inlineData"], f);
	let p = N(e, ["text"]);
	p != null && M(n, ["text"], p);
	let m = N(e, ["thought"]);
	m != null && M(n, ["thought"], m);
	let h = N(e, ["thoughtSignature"]);
	h != null && M(n, ["thoughtSignature"], h);
	let g = N(e, ["videoMetadata"]);
	if (g != null && M(n, ["videoMetadata"], g), N(e, ["partMetadata"]) !== void 0) throw Error("partMetadata parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	let _ = N(e, ["mediaProcessing"]);
	_ != null && M(n, ["mediaProcessing"], _);
	let v = N(e, ["speechMetadata"]);
	v != null && M(n, ["speechMetadata"], v);
	let y = N(e, ["documentMetadata"]);
	y != null && M(n, ["documentMetadata"], y);
	let b = N(e, ["spreadsheetMetadata"]);
	b != null && M(n, ["spreadsheetMetadata"], b);
	let x = N(e, ["audioMetadata"]);
	x != null && M(n, ["audioMetadata"], x);
	let S = N(e, ["imageMetadata"]);
	return S != null && M(n, ["imageMetadata"], S), n;
}
function ES(e, t) {
	let n = {}, r = N(e, ["references"]);
	r != null && M(n, ["references"], r);
	let i = N(e, ["contents"]);
	if (i != null) {
		let e = i;
		Array.isArray(e) && (e = e.map((e) => uS(e))), M(n, ["contents"], e);
	}
	let a = N(e, ["systemInstruction"]);
	a != null && M(n, ["systemInstruction"], uS(a));
	let o = N(e, ["tools"]);
	if (o != null) {
		let e = o;
		Array.isArray(e) && (e = e.map((e) => nC(e))), M(n, ["tools"], e);
	}
	return n;
}
function eC(e, t) {
	let n = {}, r = N(e, ["id"]);
	r != null && M(n, ["id"], r);
	let i = N(e, ["toolType"]);
	i != null && M(n, ["toolType"], i);
	let a = N(e, ["args"]);
	if (a != null && M(n, ["args"], a), N(e, ["toolName"]) !== void 0) throw Error("toolName parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return n;
}
function tC(e, t) {
	let n = {}, r = N(e, ["id"]);
	r != null && M(n, ["id"], r);
	let i = N(e, ["toolType"]);
	i != null && M(n, ["toolType"], i);
	let a = N(e, ["response"]);
	return a != null && M(n, ["response"], a), n;
}
function nC(e, t) {
	let n = {}, r = N(e, ["retrieval"]);
	r != null && M(n, ["retrieval"], r);
	let i = N(e, ["googleMaps"]);
	i != null && M(n, ["googleMaps"], i);
	let a = N(e, ["mcpServers"]);
	if (a != null) {
		let e = a;
		Array.isArray(e) && (e = e.map((e) => wS(e))), M(n, ["mcpServers"], e);
	}
	let o = N(e, ["codeExecution"]);
	o != null && M(n, ["codeExecution"], o);
	let s = N(e, ["computerUse"]);
	s != null && M(n, ["computerUse"], s);
	let c = N(e, ["enterpriseWebSearch"]);
	c != null && M(n, ["enterpriseWebSearch"], c);
	let l = N(e, ["exaAiSearch"]);
	l != null && M(n, ["exaAiSearch"], l);
	let u = N(e, ["functionDeclarations"]);
	if (u != null) {
		let e = u;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["functionDeclarations"], e);
	}
	let d = N(e, ["googleSearch"]);
	d != null && M(n, ["googleSearch"], d);
	let f = N(e, ["googleSearchRetrieval"]);
	f != null && M(n, ["googleSearchRetrieval"], f);
	let p = N(e, ["parallelAiSearch"]);
	p != null && M(n, ["parallelAiSearch"], p);
	let m = N(e, ["urlContext"]);
	if (m != null && M(n, ["urlContext"], m), N(e, ["fileSearch"]) !== void 0) throw Error("fileSearch parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return n;
}
function rC(e, t) {
	let n = {}, r = N(e, ["name"]);
	r != null && M(n, ["model"], r);
	let i = N(e, ["name"]);
	return i != null && M(n, ["endpoint"], i), n;
}
function iC(e, t) {
	let n = {};
	if (N(e, ["gcsUri"]) !== void 0) throw Error("gcsUri parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	if (N(e, ["vertexDatasetResource"]) !== void 0) throw Error("vertexDatasetResource parameter is only supported in Gemini Enterprise Agent Platform mode, not in Gemini Developer API mode.");
	let r = N(e, ["examples"]);
	if (r != null) {
		let e = r;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["examples", "examples"], e);
	}
	return n;
}
function aC(e, t, n) {
	let r = {}, i = N(n, ["config", "method"]);
	if (i === void 0 && (i = "SUPERVISED_FINE_TUNING"), i === "SUPERVISED_FINE_TUNING") {
		let n = N(e, ["gcsUri"]);
		t !== void 0 && n != null && M(t, ["supervisedTuningSpec", "trainingDatasetUri"], n);
	} else if (i === "PREFERENCE_TUNING") {
		let n = N(e, ["gcsUri"]);
		t !== void 0 && n != null && M(t, ["preferenceOptimizationSpec", "trainingDatasetUri"], n);
	} else if (i === "DISTILLATION") {
		let n = N(e, ["gcsUri"]);
		t !== void 0 && n != null && M(t, ["distillationSpec", "promptDatasetUri"], n);
	} else if (i === "REINFORCEMENT_TUNING") {
		let n = N(e, ["gcsUri"]);
		t !== void 0 && n != null && M(t, ["reinforcementTuningSpec", "trainingDatasetUri"], n);
	}
	let a = N(n, ["config", "method"]);
	if (a === void 0 && (a = "SUPERVISED_FINE_TUNING"), a === "SUPERVISED_FINE_TUNING") {
		let n = N(e, ["vertexDatasetResource"]);
		t !== void 0 && n != null && M(t, ["supervisedTuningSpec", "trainingDatasetUri"], n);
	} else if (a === "PREFERENCE_TUNING") {
		let n = N(e, ["vertexDatasetResource"]);
		t !== void 0 && n != null && M(t, ["preferenceOptimizationSpec", "trainingDatasetUri"], n);
	} else if (a === "DISTILLATION") {
		let n = N(e, ["vertexDatasetResource"]);
		t !== void 0 && n != null && M(t, ["distillationSpec", "promptDatasetUri"], n);
	} else if (a === "REINFORCEMENT_TUNING") {
		let n = N(e, ["vertexDatasetResource"]);
		t !== void 0 && n != null && M(t, ["reinforcementTuningSpec", "trainingDatasetUri"], n);
	}
	if (N(e, ["examples"]) !== void 0) throw Error("examples parameter is only supported in Gemini Developer API mode, not in Gemini Enterprise Agent Platform mode.");
	return r;
}
function oC(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["name"]);
	i != null && M(n, ["name"], i);
	let a = N(e, ["state"]);
	a != null && M(n, ["state"], ns(a));
	let o = N(e, ["createTime"]);
	o != null && M(n, ["createTime"], o);
	let s = N(e, ["tuningTask", "startTime"]);
	s != null && M(n, ["startTime"], s);
	let c = N(e, ["tuningTask", "completeTime"]);
	c != null && M(n, ["endTime"], c);
	let l = N(e, ["updateTime"]);
	l != null && M(n, ["updateTime"], l);
	let u = N(e, ["description"]);
	u != null && M(n, ["description"], u);
	let d = N(e, ["baseModel"]);
	d != null && M(n, ["baseModel"], d);
	let f = N(e, ["_self"]);
	return f != null && M(n, ["tunedModel"], rC(f)), n;
}
function sC(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["name"]);
	i != null && M(n, ["name"], i);
	let a = N(e, ["state"]);
	a != null && M(n, ["state"], ns(a));
	let o = N(e, ["createTime"]);
	o != null && M(n, ["createTime"], o);
	let s = N(e, ["startTime"]);
	s != null && M(n, ["startTime"], s);
	let c = N(e, ["endTime"]);
	c != null && M(n, ["endTime"], c);
	let l = N(e, ["updateTime"]);
	l != null && M(n, ["updateTime"], l);
	let u = N(e, ["error"]);
	u != null && M(n, ["error"], u);
	let d = N(e, ["description"]);
	d != null && M(n, ["description"], d);
	let f = N(e, ["baseModel"]);
	f != null && M(n, ["baseModel"], f);
	let p = N(e, ["tunedModel"]);
	p != null && M(n, ["tunedModel"], p);
	let m = N(e, ["preTunedModel"]);
	m != null && M(n, ["preTunedModel"], m);
	let h = N(e, ["supervisedTuningSpec"]);
	h != null && M(n, ["supervisedTuningSpec"], h);
	let g = N(e, ["preferenceOptimizationSpec"]);
	g != null && M(n, ["preferenceOptimizationSpec"], g);
	let _ = N(e, ["distillationSamplingSpec"]);
	_ != null && M(n, ["distillationSamplingSpec"], gS(_));
	let v = N(e, ["distillationSpec"]);
	v != null && M(n, ["distillationSpec"], _S(v));
	let y = N(e, ["reinforcementTuningSpec"]);
	y != null && M(n, ["reinforcementTuningSpec"], y);
	let b = N(e, ["tuningDataStats"]);
	b != null && M(n, ["tuningDataStats"], b);
	let x = N(e, ["encryptionSpec"]);
	x != null && M(n, ["encryptionSpec"], x);
	let S = N(e, ["partnerModelTuningSpec"]);
	S != null && M(n, ["partnerModelTuningSpec"], S);
	let C = N(e, ["customBaseModel"]);
	C != null && M(n, ["customBaseModel"], C);
	let w = N(e, ["evaluateDatasetRuns"]);
	if (w != null) {
		let e = w;
		Array.isArray(e) && (e = e.map((e) => e)), M(n, ["evaluateDatasetRuns"], e);
	}
	let T = N(e, ["experiment"]);
	T != null && M(n, ["experiment"], T);
	let E = N(e, ["fullFineTuningSpec"]);
	E != null && M(n, ["fullFineTuningSpec"], E);
	let D = N(e, ["labels"]);
	D != null && M(n, ["labels"], D);
	let ee = N(e, ["outputUri"]);
	ee != null && M(n, ["outputUri"], ee);
	let te = N(e, ["pipelineJob"]);
	te != null && M(n, ["pipelineJob"], te);
	let O = N(e, ["serviceAccount"]);
	O != null && M(n, ["serviceAccount"], O);
	let k = N(e, ["tunedModelDisplayName"]);
	k != null && M(n, ["tunedModelDisplayName"], k);
	let A = N(e, ["tuningJobMetadata"]);
	A != null && M(n, ["tuningJobMetadata"], A);
	let ne = N(e, ["tuningJobState"]);
	ne != null && M(n, ["tuningJobState"], ne);
	let re = N(e, ["veoLoraTuningSpec"]);
	re != null && M(n, ["veoLoraTuningSpec"], re);
	let ie = N(e, ["veoTuningSpec"]);
	ie != null && M(n, ["veoTuningSpec"], ie);
	let ae = N(e, ["gcsMetricsUri"]);
	ae != null && M(n, ["gcsMetricsUri"], ae);
	let oe = N(e, ["omniLoraTuningSpec"]);
	return oe != null && M(n, ["omniLoraTuningSpec"], oe), n;
}
function cC(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["name"]);
	i != null && M(n, ["name"], i);
	let a = N(e, ["metadata"]);
	a != null && M(n, ["metadata"], a);
	let o = N(e, ["done"]);
	o != null && M(n, ["done"], o);
	let s = N(e, ["error"]);
	return s != null && M(n, ["error"], s), n;
}
function lC(e, t) {
	let n = {}, r = N(e, ["gcsUri"]);
	r != null && M(n, ["validationDatasetUri"], r);
	let i = N(e, ["vertexDatasetResource"]);
	return i != null && M(n, ["validationDatasetUri"], i), n;
}
function uC(e, t) {
	let n = {}, r = N(e, ["parent"]);
	r != null && M(n, ["_url", "parent"], r);
	let i = N(e, ["sampleResponse"]);
	i != null && M(n, ["sampleResponse"], uS(i));
	let a = N(e, ["example"]);
	a != null && M(n, ["example"], ES(a));
	let o = N(e, ["singleRewardConfig"]);
	o != null && M(n, ["singleRewardConfig"], o);
	let s = N(e, ["compositeRewardConfig"]);
	return s != null && M(n, ["compositeRewardConfig"], s), n;
}
function dC(e, t) {
	let n = {}, r = N(e, ["sdkHttpResponse"]);
	r != null && M(n, ["sdkHttpResponse"], r);
	let i = N(e, ["overallReward"]);
	i != null && M(n, ["overallReward"], i);
	let a = N(e, ["error"]);
	a != null && M(n, ["error"], a);
	let o = N(e, ["rewardInfoDetails"]);
	return o != null && M(n, ["rewardInfoDetails"], o), n;
}
var fC = class extends st {
	constructor(e) {
		super(), this.apiClient = e, this.list = async (e = {}) => new hl(ml.PAGED_ITEM_TUNING_JOBS, (e) => this.listInternal(e), await this.listInternal(e), e), this.get = async (e) => await this.getInternal(e), this.tune = async (e) => {
			if (this.apiClient.isVertexAI()) {
				if (e.baseModel.startsWith("projects/")) {
					let t = { tunedModelName: e.baseModel };
					e.config?.preTunedModelCheckpointId && (t.checkpointId = e.config.preTunedModelCheckpointId);
					let n = Object.assign(Object.assign({}, e), { preTunedModel: t });
					return n.baseModel = void 0, await this.tuneInternal(n);
				}
				{
					let t = Object.assign({}, e);
					return await this.tuneInternal(t);
				}
			}
			{
				let t = Object.assign({}, e), n = await this.tuneMldevInternal(t), r = "";
				return n.metadata !== void 0 && n.metadata.tunedModel !== void 0 ? r = n.metadata.tunedModel : n.name !== void 0 && n.name.includes("/operations/") && (r = n.name.split("/operations/")[0]), {
					name: r,
					state: gr.JOB_STATE_QUEUED
				};
			}
		};
	}
	async getInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = bS(e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => sC(e));
		}
		{
			let r = yS(e);
			return t = j("{name}", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => oC(e));
		}
	}
	async listInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = SS(e);
			return t = j("tuningJobs", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "GET",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = CS(e), n = new _a();
				return Object.assign(n, t), n;
			});
		}
		throw Error("This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).");
	}
	async cancel(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = sS(e);
			return t = j("{name}:cancel", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = lS(e), n = new va();
				return Object.assign(n, t), n;
			});
		}
		{
			let r = oS(e);
			return t = j("{name}:cancel", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = cS(e), n = new va();
				return Object.assign(n, t), n;
			});
		}
	}
	async tuneInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = mS(e, e);
			return t = j("tuningJobs", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => sC(e));
		}
		throw Error("This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).");
	}
	async tuneMldevInternal(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) throw Error("This method is only supported by the Gemini Developer API.");
		{
			let r = pS(e);
			return t = j("tunedModels", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => cC(e));
		}
	}
	async validateReward(e) {
		let t = "", n = {};
		if (this.apiClient.isVertexAI()) {
			let r = uC(e);
			return t = j("{parent}/tuningJobs:validateReinforcementTuningReward", r._url), n = r._query, delete r._url, delete r._query, this.apiClient.request({
				path: t,
				queryParams: n,
				body: JSON.stringify(r),
				httpMethod: "POST",
				httpOptions: e.config?.httpOptions,
				abortSignal: e.config?.abortSignal
			}).then((e) => e.json().then((t) => {
				let n = t;
				return n.sdkHttpResponse = { headers: e.headers }, n;
			})).then((e) => {
				let t = dC(e), n = new ya();
				return Object.assign(n, t), n;
			});
		}
		throw Error("This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).");
	}
}, pC = class {
	async download(e, t) {
		throw Error("Download to file is not supported in the browser, please use a browser compliant download like an <a> tag.");
	}
}, mC = 8388608, hC = 3, gC = 1e3, _C = 2, vC = "x-goog-upload-status";
async function yC(e, t, n, r) {
	let i = await xC(e, t, n, r), a = await i?.json();
	if (i?.headers?.[vC] !== "final") throw Error("Failed to upload file: Upload status is not finalized.");
	return a.file;
}
async function bC(e, t, n, r) {
	let i = await xC(e, t, n, r), a = await i?.json();
	if (i?.headers?.[vC] !== "final") throw Error("Failed to upload file: Upload status is not finalized.");
	let o = bt(a), s = new oo();
	return Object.assign(s, o), s;
}
async function xC(e, t, n, r) {
	let i = t, a = r?.baseUrl || n.clientOptions.httpOptions?.baseUrl;
	if (a) {
		let e = new URL(a), n = new URL(t);
		n.protocol = e.protocol, n.host = e.host, n.port = e.port, i = n.toString();
	}
	let o = 0, s = 0, c = new na(new Response()), l = "upload";
	for (o = e.size; s < o;) {
		let t = Math.min(mC, o - s), a = e.slice(s, s + t);
		s + t >= o && (l += ", finalize");
		let u = 0, d = gC;
		for (; u < hC;) {
			let e = Object.assign(Object.assign({}, r?.headers || {}), {
				"X-Goog-Upload-Command": l,
				"X-Goog-Upload-Offset": String(s)
			});
			if ((c = await n.request({
				path: "",
				body: a,
				httpMethod: "POST",
				httpOptions: Object.assign(Object.assign({}, r), {
					apiVersion: "",
					baseUrl: i,
					headers: e
				})
			}))?.headers?.[vC]) break;
			u++, await CC(d), d *= _C;
		}
		if (s += t, c?.headers?.[vC] !== "active") break;
		if (o <= s) throw Error("All content has been uploaded, but the upload status is not finalized.");
	}
	return c;
}
async function SC(e) {
	return {
		size: e.size,
		type: e.type
	};
}
function CC(e) {
	return new Promise((t) => setTimeout(t, e));
}
var wC = class {
	async upload(e, t, n, r) {
		if (typeof e == "string") throw Error("File path is not supported in browser uploader.");
		return await yC(e, t, n, r);
	}
	async uploadToFileSearchStore(e, t, n, r) {
		if (typeof e == "string") throw Error("File path is not supported in browser uploader.");
		return await bC(e, t, n, r);
	}
	async stat(e) {
		if (typeof e == "string") throw Error("File path is not supported in browser uploader.");
		return await SC(e);
	}
}, TC = class {
	constructor() {
		this.supportsHeaders = !1;
	}
	create(e, t, n) {
		return new EC(e, t, n);
	}
}, EC = class {
	constructor(e, t, n) {
		this.url = e, this.headers = t, this.callbacks = n;
	}
	connect() {
		this.ws = new WebSocket(this.url), this.ws.onopen = this.callbacks.onopen, this.ws.onerror = this.callbacks.onerror, this.ws.onclose = this.callbacks.onclose, this.ws.onmessage = this.callbacks.onmessage;
	}
	send(e) {
		if (this.ws === void 0) throw Error("WebSocket is not connected");
		this.ws.send(e);
	}
	close() {
		if (this.ws === void 0) throw Error("WebSocket is not connected");
		this.ws.close();
	}
}, ew = "x-goog-api-key", tw = class {
	constructor(e) {
		this.apiKey = e;
	}
	async addAuthHeaders(e, t) {
		if (e.get(ew) === null) {
			if (this.apiKey.startsWith("auth_tokens/")) throw Error("Ephemeral tokens are only supported by the live API.");
			if (!this.apiKey) throw Error("API key is missing. Please provide a valid API key.");
			e.append(ew, this.apiKey);
		}
	}
}, nw = class {
	getNextGenClient() {
		let e = this.httpOptions;
		return this._nextGenClient === void 0 && (this._nextGenClient = Z(this.apiClient, { timeout_ms: e?.timeout })), e?.extraBody && console.warn("GoogleGenAI: Client level httpOptions.extraBody is not supported by the Gemini NextGen client and will be ignored."), this._nextGenClient;
	}
	get interactions() {
		return this._interactions === void 0 && (this._interactions = new o2(this.apiClient, new TC())), this._interactions;
	}
	get webhooks() {
		return this._webhooks === void 0 && (this._webhooks = new l2(this.apiClient)), this._webhooks;
	}
	get agents() {
		return this._agents === void 0 && (console.warn("GoogleGenAI.agents: Agents usage is experimental and may change in future versions."), this._agents = new c2(this.apiClient)), this._agents;
	}
	get triggers() {
		return this._triggers === void 0 && (console.warn("GoogleGenAI.triggers: Triggers usage is experimental and may change in future versions."), this._triggers = new u2(this.apiClient)), this._triggers;
	}
	get environments() {
		return this._environments === void 0 && (console.warn("GoogleGenAI.environments: Environments usage is experimental and may change in future versions."), this._environments = new w2(this.apiClient)), this._environments;
	}
	get credentials() {
		return this._credentials === void 0 && (console.warn("GoogleGenAI.credentials: Credentials usage is experimental and may change in future versions."), this._credentials = new T2(this.apiClient)), this._credentials;
	}
	get voices() {
		return this._voices === void 0 && (this._voices = new E2(this.apiClient)), this._voices;
	}
	get decisions() {
		return this._decisions === void 0 && (this._decisions = new e4(this.apiClient)), this._decisions;
	}
	constructor(e = {}) {
		if (e.apiKey == null) throw Error("An API Key must be set when running in a browser");
		if (e.project || e.location) throw Error("Vertex AI project based authentication is not supported on browser runtimes. Please do not provide a project or location.");
		this.vertexai = e.vertexai ?? !1, this.apiKey = e.apiKey;
		let t = h(e.httpOptions, e.vertexai, void 0, void 0);
		t && (e.httpOptions ? e.httpOptions.baseUrl = t : e.httpOptions = { baseUrl: t }), this.apiVersion = e.apiVersion, this.httpOptions = e.httpOptions;
		let n = new tw(this.apiKey);
		this.apiClient = new f5({
			auth: n,
			apiVersion: this.apiVersion,
			apiKey: this.apiKey,
			vertexai: this.vertexai,
			httpOptions: this.httpOptions,
			userAgentExtra: "gl-node/web",
			uploader: new wC(),
			downloader: new pC()
		}), this.models = new c9(this.apiClient), this.live = new r7(this.apiClient, n, new TC()), this.batches = new gl(this.apiClient), this.chats = new rd(this.models, this.apiClient), this.caches = new Tu(this.apiClient), this.files = new _d(this.apiClient), this.operations = new l9(this.apiClient), this.authTokens = new T9(this.apiClient), this.tunings = new fC(this.apiClient), this.fileSearchStores = new aS(this.apiClient);
	}
};
export { nw as GoogleGenAI, sr as Modality };
