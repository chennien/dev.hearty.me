"use strict";

// GA init
window.dataLayer = window.dataLayer || [];
dataLayer.push({event: "custom", event_name: "hearty_test"});

$.ajaxSetup({scriptCharset: "utf-8", cache: true});
$.wait = function(ms){
	var d = $.Deferred();
	setTimeout(() => d.resolve(), ms);
	return d;
};

// GitHub 靜態檔（jsDelivr）版本
var HJ_GH_REPO = "heartyme/web.hearty.me",
	HJ_GH_COMMIT = "939abcb2eb00e66a121d6d0eb3f0ea029fcc239a"; // "main"

$(function(){
	_h_init(); // 語系檔
	hj_firebase_init();
});

check_hostname();

// 通用更新
function hj_update(d){
	return $.ajax({
		url: "/update", 
		type: "POST", 
		dataType: "json", 
		data: d, 
		async: true
	});
}
	function update(d){
		let r = $.ajax({
			url: "/update", 
			type: "POST", 
			dataType: "json", 
			data: d,
			async: false
		});
		return r.status>=200 && r.status<300 || r.status==304 ? 
			JSON.parse(r.responseText) : false;
	}

function is_touch_device(){
	return ("ontouchstart" in window || ("maxTouchPoints" in navigator && navigator.maxTouchPoints>0)) && !matchMedia("(pointer:fine)").matches;
}

function check_OS(os){
	let u = navigator.userAgent || "", 
		d = /iP(ad|hone|od)|watchOS/i.test(u) ? ["iOS"] : 
			u.match(/Windows|Macintosh|Android|Linux/gi) || [];
	d = d.length>0 ? d[d.length-1] : "";

	// iPadOS
	if(d=="Macintosh" && is_touch_device()) d = "iOS";

	return os==null ? d : os==d;
}
function check_browser(browser){
	let u = navigator.userAgent || "", 
		b = /^((?!chrome|android).)*safari|Hearty_(iOS|macOS)/i.test(u) ? ["Safari"] : 
			u.match(/(HuaWei|Ya|UC|QQ|BIDU|LB|Oppo|Miui|Vivo)browser|MetaSr|Maxthon|Edg(e|)|Opera(| Mini)|OPR|Firefox|Chrom(e|ium)|Trident|MSIE/gi) || [];
	b = b.length>0 ? b[b.length-1] : "";
	return browser==null ? b : browser==b;
}
function check_hjapp(app){
	let a = (navigator.userAgent || "").match(/Hearty_(iOS|Android|macOS)/);
	a = a ? a[1] : false;
	return app==null ? a : app==a;
}

// 具原生橋接 (wv? 指令、推播、分享) 的 App：iOS、Android，以及 Mac Catalyst 版 macOS App (>= 2.612，與 iOS 共用版號)；
// 舊版 macOS App (2.0.x／2.1.x) 沒有橋接，不算
function hj_native_app(){
	let app = check_hjapp();
	if(app=="iOS" || app=="Android") return true;
	return app=="macOS" && hj_version_gte(hj_app_version(), "2.612");
}

// PWA, including: chromeless shortcuts & UWP on Microsoft Store
function check_hjpwa(){
	return matchMedia("(display-mode:standalone)").matches;
}

function hj_getScript(url, onsuccess, onerror, attrs){
	let opt = {
		type: "GET",
		dataType: "script",
		url: url,
		success: onsuccess || $.noop,
		error: onerror || $.noop,
		cache: true,
		scriptCharset: "utf-8"
	};
	// jQuery 3.4+ 的選項名稱為 scriptAttrs（指定時改以 <script> 標籤載入）；未指定時維持原載入方式
	if(attrs) opt.scriptAttrs = attrs;
	return $.ajax(opt);
}
	// 主 CDN 失敗時改用備援 CDN；回傳的 promise 反映最終結果（備援成功即 resolve），onerror 只在兩者皆失敗時呼叫
	function hj_getScript_fallback(primary, backup, onsuccess, onerror){
		return hj_getScript(primary, onsuccess).then(null, function(){
			return hj_getScript(backup, onsuccess, onerror);
		});
	}
	function hj_getScript_npm(path, onsuccess, onerror){
		path = path || "jquery@4.0.0/dist/jquery.min.js";
		return hj_getScript_fallback("//cdn.jsdelivr.net/npm/"+path, "//unpkg.com/"+path, onsuccess, onerror);
	}
	function hj_getScript_gh(p, onsuccess, onerror){
		p = p || {};
			if(!("repo" in p)) p["repo"] = HJ_GH_REPO;
			if(!("path" in p)) p["path"] = "";
			if(!("commit" in p)) p["commit"] = HJ_GH_COMMIT;

		let file = "/gh/"+p["repo"]+"@"+p["commit"]+"/"+p["path"];
		return hj_getScript_fallback("//cdn.jsdelivr.net"+file, "//fastly.jsdelivr.net"+file, onsuccess, onerror);
	}
	function hcaptcha_init(f){
		if("hcaptcha" in window){
			f();
		}
		else{
			hj_loading();
			hj_getScript("//js.hcaptcha.com/1/api.js").then(function(){
				hj_loading(false);
			}).then(f);
		}
	}

function hj_getFile(url, filename, callback){
	if("fetch" in window){
		alertify.success('<i class="fas fa-arrow-alt-to-bottom"></i> '+(filename || _h("h-downloading")));

		hj_loading();
		return fetch("//"+url, {
			method: "GET", 
			mode: "cors", 
			cache: "force-cache", 
			redirect: "error"
		}).then(function(r){
			if(!r.ok) throw new Error();
			return r.blob();
		}).then(function(b){
			let u = URL.createObjectURL(b);
			$("<a>", {
				href: u,
				download: decodeURIComponent(filename || url.split("/").pop() || "")
			}).get(0).click();
			URL.revokeObjectURL(u);

			if(typeof callback=="function") callback();
		}).catch(function(){
			open_url("//"+url);
		}).finally(function(){
			hj_loading(false);
		});
	}
	else{
		open_url("//"+url);
	}
}

function hj_jsdelivr(){
	return "//cdn.jsdelivr.net/gh/"+HJ_GH_REPO+"@"+HJ_GH_COMMIT+"/";
}

// 語系檔
function _h_init(){
	if(typeof _h$=="object" && $("[data-h]").length>0){
		$("body *,title").each(function(){
			let o = Object.assign({}, this.dataset), // 複製一份，迴圈中移除屬性不影響走訪
				$t = $(this);

			for(let k in o){
				// 文字
				if(k=="h"){
					let s = _h(o[k]),
						v = s.replace(/\n/g, "");

					if($t.is("title")) $t.text(v); // document.title
					else $t.prepend(s.replace(/\n/g, "<br>")).attr({title: v});
					$t.removeAttr("data-h");
				}
				// 日期
				else if(k=="h_date"){
					let d = o[k] ? date_format(o[k], true) : "";
					$t.attr({
						"data-date": d,
						title: d
					}).removeAttr("data-"+k);
				}
				// 屬性
				else if(k.startsWith("h_")){
					let v = _h(o[k]), // 索引查詢
						attr = {}; // 待寫入值

					k = k.slice(2); // 去掉 h_

					if(k=="title"){
						if($t.is("input,textarea,[contenteditable]")) attr["placeholder"] = v;
						else if($t.is("img")) attr["alt"] = v;
					}

					// 除 title/href/src/download，其他皆為 data-{k}
					attr[ ["title","href","src","download"].includes(k) ? k : "data-"+k ] = v;
					$t.attr(attr).removeAttr("data-h_"+k);
				}
			}
		});
	}
}

function _h(k, x){
	k = (k||"").toString().split("-");
	if(!!window._h$ && k.length>1 && k[0] in _h$ && k[1] in _h$[k[0]]){
		let v = _h$[k[0]][k[1]][k[2]];
		if(v==null) v = _h$[k[0]][k[1]] || "";

		if(typeof x=="object"){
			for(let i in x) v = v.replace(i, x[i]);
		}
		return v;
	}
	else{
		if(!!k[0]){
			k = "("+k.join("-")+")";
			console.warn("_h$"+k+" is missing");
		}
		return k;
	}
}

function check_hostname(){
	// 禁用外部 iframe（跨網域時讀取 top.location 會丟出 SecurityError，同樣視為外部）
	let site = h => h.split(".").slice(-2).join("."),
		framed;
	try{
		framed = site(top.location.hostname)!=site(self.location.hostname);
	}
	catch(e){
		framed = true;
	}

	if(framed){
		try{
			top.location.href = self.location.href;
		}
		catch(e){}
	}
	else if(location.hostname!="hearty.me"){
		let u = location.href.replace(location.hostname, "hearty.me");
		$(function(){
			msg('<h3><i class="far fa-wrench"></i> Testing Purposes Only</h3><i class="fab fa-cloudflare"></i> "<u>'+location.hostname+'</u>" is used to demonstrate a known bug, please use the service on our primary domain: <u>hearty.me</u> to prevent issues.', "Back", function(){
				top.location.href = u;
			});
		});
		setTimeout(function(){top.location.href = u;}, 10000);
	}
}

// CSS 支援檢查
function cssFeatureSupported(prop, value){
	if("CSS" in window){
		return CSS.supports(prop, value);
	}
	else{
		let d = document.createElement("div");
		d.style[prop] = value;
		return d.style[prop]==value;
	}
}

// 網址參數
function getUrlPara(para){
	return new URLSearchParams(location.search).get(para);
}

// 取得 Cookie
function getcookie(cname){
	let name = cname+"=";
	for(let c of document.cookie.split(";")){
		c = c.trim();
		if(c.startsWith(name)) return c.slice(name.length);
	}
	return "";
}

// 設定 Cookie
function setcookie(cname, val, days_added){
	if(typeof val=="undefined") val = "";

	let d = new Date();
	d.setDate(d.getDate()+(days_added||1));
	document.cookie = (cname||"")+"="+val+";expires="+d.toUTCString()+";domain=."+document.domain+";path=/;samesite=lax;secure";
}

// 預設訊息
function hj_alert(t){
	alert(t);
}

// 振動
function hj_vibrate(s){
	let v = "vibrate" in navigator;
	if(v) navigator.vibrate([s||80]);
	return v;
}

// 外開連結
function open_url(l){
	// 當 Android App 使用 onclick 將會開到前一張載入的圖片，因而改用 wvtab=1
	// if(!window.hj_test && check_hjapp("Android"))
	if(check_hjapp("Android"))
		location.href = l+(l.indexOf("?")>0 ? "&":"?")+"wvtab=1";
	else
		window.open(l, "_blank");
}

function account_status(){
	return hj_update({action: "account_status"});
}

function msg(txt, btn, callback){
	txt = (txt || "").toString();
	btn = btn || _h("h-ok");
	callback = callback || function(){};

	if($(".alertify-cover:visible").length>0){
		$.wait(1500).then(function(){
			msg(txt, btn, callback);
		});
	}
	else{
		alertify.set({labels:{ok: btn}});
		alertify.alert(txt || '<i class="far fa-info-circle"></i> '+_h("h-err"), callback);
	}
}

function alertify_input_custom(a, c){
	let $a = $("#alertify .alertify-text");
	if(a && typeof a=="object"){
		if(a.type=="password") $a.wrap("<form></form>"); // Password field should be contained in a form: https://www.chromium.org/developers/design-documents/create-amazing-password-forms/
		if(!("autocomplete" in a)) a["autocomplete"] = "off";
		if(!("autocapitalize" in a)) a["autocapitalize"] = "off";
		a["required"] = "";
		$a.attr(a);
	}
	if(c && typeof c=="object"){
		$a.css(c);
	}
	return $a;
}
	function alertify_input_shake(){
		return shake($("#alertify .alertify-text"));
	}

// Enter 鍵
function press_enter(e, action){
	if((e.keyCode || e.which)==13){
		let fn = window[action];
		if(typeof fn=="function") fn();
	}
}

// Google 表單
function gform_post(uri, data){
	if("fetch" in window && "URLSearchParams" in window){
		data = data || {}; // 須為物件：URLSearchParams 會忽略陣列上的具名屬性
		if(!data["emailAddress"]) data["emailAddress"] = getcookie("hearty_em")||"guest@hearty.me";

		return fetch("//docs.google.com/forms/d/e/"+uri+"/formResponse", {
			method: "POST", 
			mode: "no-cors", 
			body: new URLSearchParams(data)
		});
	}
}

// QRcode
function get_qrcode($qr, url, fn){
	$qr = $qr || $(".qrcode");

	if("QRCode" in window){
		let icon = "https://i.hearty.app/b/images/qrcode.icon.png?o=1";

		new QRCode($qr.empty().get(0), {
			text: url || location.href.replace("//hearty.me", "//o.hearty.me"), 
			width: 180, 
			height: 180, 
			dotScale: 0.8, 
			colorDark : "#555",
			colorLight : "#fff",
			correctLevel : QRCode.CorrectLevel.H, // L, M, Q, H

			logo: icon, 
			backgroundImage: icon, 
			backgroundImageAlpha: 0.1,

			PO: "#a78d8d", 
			PI: "#bdaaaa", 

			// alignment color
			AO: "#bdaaaa", 
			AI: "#a78d8d", 

			crossOrigin: "anonymous", 
			onRenderingEnd: function(options, datauri){
				$qr.attr({
					href: datauri, 
					download: fn || _h("h-qr"), 
					title: _h("h-qr")
				}).slideDown().css({cursor: "s-resize"});
			}
		});
	}
	else{
		hj_getScript_gh({
			repo: "ushelp/EasyQRCodeJS", 
			path: "dist/easy.qrcode.min.js", 
			commit: "4.6.2"
		}, function(){
			get_qrcode($qr, url, fn);
		});
	}
}

// 現在時戳
function timestamping(){
	return Date.now()/1e3|0;
}

function today(tz_diff){
	// YYYY-MM-DD
	// GMT+8: today(8);
	// GMT: today(0);
	// localtime: today();

	tz_diff = parseInt(tz_diff);
	if(isNaN(tz_diff))
		return new Date().toLocaleDateString("sv");
	else
		return new Date(Date.now()+tz_diff*36e5).toISOString().split("T")[0]; // GMT+8
}

// 當地日期
function date_format(d, inclue_year){
	if(!d){
		d = new Date();
	}
	// 日期字串：yyyy-mm-dd
	else if(isNaN(d)){
		d = new Date(d);
	}
	// 數字時戳
	else{
		d = new Date(parseInt(d)*1000);
	}

	let opt = {month: "short", day: "numeric"};
	if(inclue_year) opt["year"] = "numeric";

	return d.toLocaleDateString(hj_lang(), opt);
}

// 動態式呼叫 JS 函數
function dynamic_function(fn, ...args){
	// strict mode 下 this 為 undefined，須明確指定 window
	window[fn].apply(null, args);
}

// 特殊字元消毒
function htmlspecialchars(str){
	return !!str ? str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;') : "";
}
function htmlDecode(i){
	// DOMParser 不執行 script、不載入圖片 (避免 <img onerror> XSS)；<body> 前綴保留開頭空白
	return new DOMParser().parseFromString("<!doctype html><body>"+(i || ""), "text/html").body.textContent;
}

// 抖動
function shake($e){
	let l = 20;
	for(let i=0; i<8; i++)
		$e.animate({
			"margin-left": "+="+(l=-l)+"px",
			"margin-right": "-="+l+"px"
		}, 50);

	return $e;
}

function nth(n){
	// stackoverflow.com/a/39466341
	return [,"st","nd","rd"][n/10%10^1&&n%10]||"th";
}

// 跳脫 Line 內建瀏覽器
function leave_InAppBrowser(){
	let o = getUrlPara("openExternalBrowser");
	if((navigator.userAgent || "").indexOf("Line/")>0 && !o){
		let u = location.href;
		location.href = u+(u.indexOf("?")>0 ? "&":"?")+"openExternalBrowser=1";
	}
	else if(o){
		try{
			let u = new URL(location);
			u.searchParams.delete("openExternalBrowser");

			if(typeof history.replaceState=="function")
				history.replaceState(
					{}, 
					document.title, 
					u.pathname+u.search
				);
		}
		catch(e){}
	}
}

function numberWithCommas(x){
	return (x||"").toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")||"0";
	// return Number(x).toLocaleString();
}

// 首字大寫
function capitalizeFirstLetter(str){
	return str==null ? "" : str.charAt(0).toUpperCase()+str.slice(1);
}

function ga_evt_push(evt, val){
	if(!evt) return;

	// GA
	if(typeof dataLayer!="undefined"){
		try{
			window.dataLayer.push({
				event: "custom", 
				event_name: evt, 
				event_value: val
			});
		}
		catch(e){}
	}

	// Mixpanel
	if(typeof mixpanel!="undefined"){
		try{
			if(!val) mixpanel.track(evt);
			else mixpanel.track(evt, val);
		}
		catch(e){}
	}

	fa_evt_push(evt, val);
}
	// Firebase Analytics
	function fa_evt_push(evt, val){
		// cdn.jsdelivr.net/npm/firebase@13.2.0/firebase-analytics-compat.js
		try{
			// Android（WebMessageListener，僅 hearty.me 網域注入；舊版 App 無 postMessage，自動略過）
			if(window.hj_AnalyticsWebInterface && typeof window.hj_AnalyticsWebInterface.postMessage=="function")
				window.hj_AnalyticsWebInterface.postMessage(JSON.stringify({
					command: "logEvent", name: evt, parameters: val || {}
				}));

			// iOS
			else if(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.hj_AnalyticsWebInterface) 
				window.webkit.messageHandlers.hj_AnalyticsWebInterface.postMessage({
					command: "logEvent", name: evt, parameters: val
				});

			// Web
			else if(typeof firebase!="undefined" && "analytics" in firebase) 
				firebase.analytics().logEvent(evt, val);
		}
		catch(e){}
	}

function fb_evt_push(evt, val){
	if(!evt) return;

	// fb.com/business/help/402791146561655
	let is_custom = ["AddPaymentInfo","AddToCart","AddToWishlist","CompleteRegistration","Contact","CustomizeProduct","Donate","FindLocation","InitiateCheckout","Lead","Purchase","Schedule","Search","StartTrial","SubmitApplication","Subscribe","ViewContent"].indexOf(evt)<0;

	if(typeof fbq!="undefined"){
		try{
			fbq("track"+(is_custom ? "Custom" : ""), evt, val);
		}
		catch(e){}
	}

	// 只傳送標準事件
	if(!is_custom){
		// LINE Tag
		if(evt!="Purchase") ln_evt_push(evt);

		// Dcard Pixel
		if(typeof dadk!="undefined"){
			try{
				window.dadk("track", evt);
			}
			catch(e){}
		}
	}
}

// OpenAI Pixel
function oa_evt_push(evt, type){
	if(!evt) return;

	if(typeof oaiq!="undefined"){
		try{
			oaiq(
				"measure", 
				evt, 
				{type: !type ? "customer_action" : type}
			);		
		}
		catch(e){}
	}
}

// LINE Tag
function ln_evt_push(evt){
	if(typeof _lt!="undefined"){
		try{
			_lt("send", "cv", {
				type: evt
			},["857c4e83-2167-46be-b91d-f5434a205e64"]);

			if(evt=="CompleteRegistration") ln_evt_push("Conversion");
		}
		catch(e){}
	}
}
	function ga_event_push(evt, val){
		ga_evt_push(evt, val);
		console.warn("fn ga_event_push is renamed to ga_evt_push");
	}
	function fb_event_push(custom, evt, val){
		fb_evt_push(evt, val);
		console.warn("fn fb_event_push is renamed to fb_evt_push");
	}
	// merged to ga_event_push
	function hj_mixpanel(e, p){
		if(!e) return;
		if(typeof mixpanel!="undefined"){
			if(!p) mixpanel.track(e);
			else mixpanel.track(e, p);
		}
		console.warn("fn hj_mixpanel is deprecated (merged to ga_evt_push)");
	}

function scroll2focused($e){
	$e = $e || $("body");

	$e.find("input[type='text'],input[type='email'],input[type='number'],input[type='date'],input[type='tel'],input[type='url'],textarea").on("focus", function(){
		$("html,body").animate({
			scrollTop: $(this).offset().top-($(window).innerHeight()/4)+"px"
		}, "fast");
	});
}

// 原生複製
function hj_copy($e, msg){
	hj_copy_text($e.val()||$e.text());
	alertify.success('<i class="far fa-copy"></i> '+(msg || _h("h-copy")));
}
	function hj_copy_text(t){
		t = (t||"").trim();
		if(t.length>0){
			navigator.clipboard.writeText(t);
		}
	}
	function select_input_text($e){
		if($e.length>0){
			if($e.is("input") && check_OS("iOS")){ // iOS Polyfill
				$e.get(0)?.focus();
				$e.get(0)?.setSelectionRange(0,9999);
			}
			else{
				$e.trigger("select");
			}
		}
	}

// iOS 頁面捲動錯位修正 (鍵盤彈回後)
function ios_body_position_fix(){
	window.scroll(0,0);
}

function hj_lang(){
	return ($("script[data-lang]").attr("data-lang") || navigator.language || "zh-TW").toLowerCase();
}
	function hj_lang_zhcn(){
		return /zh-CN/i.test(hj_lang());
	}
	// 語言索引 (同 libs/languages.php)
	function hj_lang_index(locale){
		let langs = ["en-us", "zh-tw", "zh-cn", "es-es", "id-id", "pt-pt", "ja-jp", "ru-ru", "fr-fr", "de-de", "tr-tr", "vi-vn", "ko-kr", "th-th", "it-it", "pl-pl", "uk-ua", "nl-nl", "ro-ro", "sw-ke", "el-gr", "hi-in", "bn-bd", "fil-ph", "ms-my", "cs-cz", "mr-in", "te-in", "ta-in", "hu-hu", "sv-se", "ha-ng", "my-mm", "am-et", "da-dk", "fi-fi", "nb-no", "sk-sk", "bg-bg"];
		locale = (locale || navigator.language || "").toLowerCase();

		// 中文：簡體 zh-cn，其餘 zh-tw
		if(/^zh\b/.test(locale)) return /^zh-(cn|sg|my|hans)/.test(locale) ? 2 : 1;

		// 完全相符，否則比對主語言碼 (別名：tl→fil、no/nn→nb)
		let i = langs.indexOf(locale);
		let primary = {tl: "fil", no: "nb", nn: "nb"}[locale.split("-")[0]] || locale.split("-")[0];
		if(i<0) i = langs.findIndex(l => l.split("-")[0]==primary);
		return i<0 ? 0 : i;
	}

function hj_ip(alt){
	// Cloudflare
	return $.ajax({
		type: "GET", 
		url: (alt ? "//api.hearty.app" : "")+"/cdn-cgi/trace", 
		async: true, 
		crossDomain: true, 
		dataType: "text"
	}).then(function(d){
		// 每行 key=value
		let o = {};
		for(let l of (d||"").split(/[\r\n]+/)){
			let i = l.indexOf("=");
			if(i>0) o[l.slice(0, i)] = l.slice(i+1);
		}
		return o.ip ? o : hj_ip_alt();
	}, function(){
		return hj_ip_alt(); // 用 then 的失敗回呼（而非 .fail）才能把備援結果傳回呼叫端
	});
}
	function hj_ip_alt(alt){
		// stackoverflow.com/a/67453686
		return $.ajax({
			type: "GET", 
			url: "//"+(alt ? "myexternalip.com/json" : "ip.heartymail.com"), 
			async: true, 
			crossDomain: true, 
			dataType: "json"
		}).then(function(d){
			return ((d["ip"]||"").split(",")[0]).trim();
		}).then(function(ip){
			return $.ajax({
				type: "GET", 
				url: "//api.hearty.app/ip/"+ip, 
				crossDomain: true, 
				async: true, 
				dataType: "json"
			}).then(function(d){
				return {
					ip: ip, 
					loc: d.countryCode || ""
				};
			});
		});
	}

function hj_localize_cn(){
	let sc = /zh-(CN|SG|MY)/i.test(hj_lang());
	if(sc){
		hj_getScript_gh({
			path: "js/diary.zhongwen.min.js", 
			// commit: "41214"
		}, function(){
			if(typeof zh_translatePage=="function") zh_translatePage();
			ga_evt_push("zhSC");
		});
	}
	return sc;
}

function hj_rate(){
	if(check_OS("Android")){
		alertify.set({labels: {ok: "😕　"+_h("h-satisfy-2"), cancel: "😘　"+_h("h-satisfy-1")}, buttonReverse: true});
		alertify.confirm("💕 "+_h("h-satisfy-0"), function(e){
			if(e) open_url("//bitly.com/3H9iHLl");
			else hj_rating();
		});
		setcookie("hearty_rated", 1, 30);
	}
	else{
		hj_rating();
	}
}
	function hj_rating(param){
		let t = _h("h-rate-0")+'<br><i class="fal fa-star"></i> <i class="fal fa-star"></i> <i class="fal fa-star"></i> <i class="fal fa-star"></i> <i class="fal fa-star"></i>';
		/* Google 商家連結：
			bitly.com/2YRuw7z
			g.co/kgs/mpL8GH#lkt=LocalPoiReviews
			g.page/heartyme/review
		*/

		// 第 1步
		if(param==null){
			let r = {
					Google: ['<i class="fab fa-google"></i> Google', "//hearty.me/wv?o=bitly.com/2YRuw7z"], 
					iOS: ['<i class="fab fa-app-store"></i> App Store', "//hearty.me/wv?o=apps.apple.com/app/id1423459636?action=write-review"], 
					Android: ['<i class="fab fa-google-play"></i> Android', "market://details?id=com.hearty.me&showAllReviews=true"]
				}, 
				a = ((check_hjapp()||"").match(/iOS|Android/)||[])[0];

			if(!is_touch_device()){ // 電腦網頁
				open_url("//www.google.com/search?q=%e6%ba%ab%e5%ba%a6%e6%97%a5%e8%a8%98&ludocid=5960759452335430689#lrd=0x3442aa2ea286a223:0x52b8df23f4015c21,3,5");
				msg('<i class="fal fa-flower"></i> '+_h("h-rate-2"), _h("h-rate-3")+' <i class="fas fa-kiss-wink-heart"></i>');
			}
			else if(!a){ // 手機網頁
				open_url("//bitly.com/2YRuw7z");
			}
			else{ // App
				alertify.set({labels: {ok: r["Google"][0], cancel: r[a][0]}, buttonReverse: true});
				alertify.confirm(t+"<br><br>"+_h("h-rate-1"), function(e){
					if(e){
						location.assign(r["Google"][1]);
						hj_rating(r[a]);
					}
					else{
						location.assign(r[a][1]);
						hj_rating(r["Google"]);
					}
				});

				// 呼叫 iOS 原生給評視窗
				location.assign("//hearty.me/wv?r=rating");
			}
			setcookie("hearty_rated", 1, 30);
		}
		// 第 2步
		else{
			msg(t, param[0], function(){
				location.assign(param[1]);
			});
		}
	}

function get_app(os, cp){
	os = os || check_OS();
	cp = cp || "topbar";

	let cn = hj_lang_zhcn(), 
		dl = {
			Android: {
				apk: "//cdn.jsdelivr.net/gh/chennien/d.hearty.app@main/android/Hearty%20Journal.apk", 
				play: "//go.hearty.me/hj_android_"+cp, 
				market: "market://details?id=com.hearty.me&showAllReviews=true"
			}, 
			iOS: "//apps.apple.com/"+(cn?"cn/":(/zh/i.test(hj_lang())?"tw/":""))+"app/id1423459636?pt=119194312&at=1010lPJU&mt=8&ct="+cp, 
			clip: "//cdn.jsdelivr.net/gh/chennien/d.hearty.app@0/ios/Hearty%20Journal.mobileconfig", 
			UWP: "//bitly.com/3ynmYFL"
		}, 
		is_Android = check_OS("Android"), 
		fname = /zh/i.test(hj_lang()) ? "溫度日記" : "Hearty Journal";

	switch(os){
		case "Android":
			if(cn){
				alertify.set({labels: {ok: '<i class="fas fa-arrow-to-bottom"></i> 以 APK 安裝', cancel: '<i class="fab fa-google-play"></i> Google Play'}, buttonReverse: true});
				alertify.confirm('<i class="fab fa-android"></i> 安卓版 App', function(e){
					open_url(dl["Android"][e ? "apk" : "play"]);
				});
			}
			else{
				open_url(dl["Android"][is_Android ? "market" : "play"]);
			}
			get_app_events(os, cp);
		break;

		case "iOS":
			open_url(dl["iOS"]);
			get_app_events(os, cp);
		break;

		case "Windows":
			// 1.1.4 (Common 2025: Chrome > Brave > Edge)
			hj_getFile(
				"d.hearty.app/win/Hearty%20Journal.exe", fname+".exe", function(){
					msg(
						check_browser("Edg") ? 
						'<img src="//i0.wp.com/hearty.me/images/downloads.edge.webp">' : 
						'<img src="//i0.wp.com/hearty.me/images/downloads.png" width="300">'
					);
			});

			get_app_events(os, cp);
		break;

		case "Macintosh":
			// 3.1.1 (Browser-Opener, Swift)
			hj_getFile("cdn.jsdelivr.net/gh/chennien/d.hearty.app@0/mac/opener/Hearty%20Journal.dmg", fname+".dmg");

			get_app_events("macOS", cp);
		break;

		case "UWP":
			open_url(dl["UWP"]);
		break;

		default:
			alertify.set({labels: {ok: '<i class="fab fa-android"></i> Android', cancel: '<i class="fab fa-apple"></i> iOS'}, buttonReverse: true});
			alertify.confirm('<i class="fal fa-mobile"></i> '+_h("i-title-0")+" | App", function(e){
				if(e){
					if(cn){
						alertify.set({labels: {ok: '<i class="fas fa-arrow-to-bottom"></i> 以 APK 安装', cancel: '<i class="fab fa-google-play"></i> Google Play'}, buttonReverse: true});
						alertify.confirm('<i class="fab fa-android"></i> 安卓应用程序', function(e){
							if(e){
								if(is_Android){
									open_url(dl["Android"]["apk"]);
								}
								else{
									msg('<i class="fal fa-qrcode"></i> 扫描二维码，以下载 APK：<br><a target="_blank" href="'+dl["Android"]["apk"]+'"><img src="//i.hearty.app/bSpa73m.png" title="下载 APK"></a>', "扫描了");
								}
							}
							else{
								open_url(dl["Android"]["play"]);
							}
						});
					}
					else{
						open_url(dl["Android"]["play"]);
					}
				}
				else{
					open_url(dl["iOS"]);
				}
				get_app_events(e?"Android":"iOS", cp);
			});
		break;
	}
}
	function get_app_events(os, cp){
		os = os || "";
		ga_evt_push("Get App", {
			event_category: "Apps", 
			event_label: os
		});
	}

// FCM
var HJ_FCM_VAPID_KEY = "BJGwjWY6MviBp3gKYq8yjJ7LQT-TUBfWphAMmq3biKDqINUv1s6l_qkvyEqF27ox3sxOoJCO_B7VDFS2qtYqozk";
// 推播改以 Firebase Installation ID（FID）註冊：compat SDK 沒有 register()，messaging 改用 modular SDK（版本與 compat 一致）。
// 另建 modular app（與 compat 為不同 registry，沿用預設名稱與同一份設定，FID 與 compat 共用 IndexedDB 的同一筆 installation）
// localStorage：HJ_FCM_MIGRATED 舊 token 遷移狀態；HJ_FCM_UPLOADED 最近一次成功上傳的「FID|帳號|週期」，每 HJ_FCM_REUPLOAD 重傳一次
var HJ_FCM_SDK = "https://www.gstatic.com/firebasejs/13.2.0/", hj_fcm_promise,
	HJ_FCM_MIGRATED = "hearty_fcm_fid", HJ_FCM_UPLOADED = "hearty_fcm_uploaded", HJ_FCM_REUPLOAD = 7*24*60*60*1000;
function hj_fcm_messaging(){
	if(!hj_fcm_promise){
		hj_fcm_promise = Promise.all([
			import(HJ_FCM_SDK+"firebase-app.js"), 
			import(HJ_FCM_SDK+"firebase-messaging.js")
		]).then(([fa, fm]) => {
			let apps = fa.getApps(), app = apps.length ? apps[0] : fa.initializeApp(firebase.app().options);
			return {fm: fm, m: fm.getMessaging(app)};
		});
		// 載入失敗（網路中斷）時下次重試
		hj_fcm_promise.catch(() => {hj_fcm_promise = null;});
	}
	return hj_fcm_promise;
}
function hj_firebase_init(){
	if(!!window.firebase){
		firebase.initializeApp({
			apiKey: "AIzaSyAfAW9Zrxe1p-7VGwvCFRVrogSfxLvfptU",
			authDomain: "hearty-me.firebaseapp.com",
			databaseURL: "https://hearty-me.firebaseio.com",
			projectId: "hearty-me",
			storageBucket: "hearty-me.appspot.com",
			messagingSenderId: "61745568427",
			appId: "1:61745568427:web:d7cc2cd1fdd72814b335ee",
			measurementId: "G-TY63VJYXKY"
		});

		// 已授權通知才載入 messaging（未授權時前景也無法顯示通知）
		if(!check_hjapp() && firebase.messaging.isSupported() && !!window.Notification && Notification.permission=="granted"){
			hj_fcm_messaging().then(({fm, m}) => {
				fm.onMessage(m, (payload) => {
					let d = payload["data"];
					new Notification(d["title"], {
						body: d["body"], 
						icon: d["badge"]
					});
				});
			}).catch(() => {});

			hj_fcm_init();
		}

		// Firebase Analytics for Web
		if("analytics" in firebase){
			firebase.analytics.isSupported().then((isSupported) => {
				if(isSupported) firebase.analytics();
			});
		}
	}
}

// App（iOS、Android）：是否該再次呼叫 /wv?r=pushnotification（localStorage: hearty_app_push = {u: 帳號, t: 時間戳}，2 天）
function hj_app_push_due(){
	const bucket = "hearty_app_push", interval = 2*24*60*60*1000, now = Date.now(), u = window.hj_username || "";
	try{
		let last = JSON.parse(localStorage.getItem(bucket) || "null");
		if(last && last.u==u && now-last.t<interval) return false;
		localStorage.setItem(bucket, JSON.stringify({u: u, t: now}));
	}
	catch(e){}
	return true;
}

// force：使用者主動同意開啟通知時傳 true，不受 App 的詢問頻率限制
function hj_fcm_init(onfinish, force){
	onfinish = onfinish || function(){};

	if(hj_native_app()){
		// App 每次收到都會照實詢問通知權限（未授權或通知被關閉時跳系統對話框或引導至設定），由網頁端避免重複打擾：
		// 自動觸發（如每次打開通知面板）時，同一帳號 2 天內只呼叫一次；換帳號時照常呼叫，以重新綁定推播
		if(!force && !hj_app_push_due()){
			onfinish();
			return;
		}
		location.assign("//hearty.me/wv?r=pushnotification"+(!window.hj_username ? "" : "&username="+hj_username));
		onfinish();
	}
	// && Notification.permission=="granted"
	else if(!!window.Notification && !!window.firebase && firebase.messaging.isSupported()){
		Notification.requestPermission().then((permission) => {
			switch(permission){
				case "granted":
					hj_fcm_fid_register(onfinish);
				break;

				case "denied":
					let bucket = "hearty_notification_denied"; 
					if(!getcookie(bucket)){
						alertify.set({labels: {ok: _h("h-notify-3"), cancel: '<i class="fas fa-toggle-on"></i> '+_h("h-notify-2")}, buttonReverse: true});
						alertify.confirm('<i class="far fa-bell-slash"></i> '+_h("h-notify-0")+"<br>"+_h("h-notify-1")+' <i class="far fa-sad-tear"></i>', function(e){
							if(!e){
								switch(check_browser()){
									case "Safari":
										open_url("//support.apple.com/guide/safari/sfri40734/mac#ibrw95cba9bb");
									break;

									case "Firefox":
										open_url("//mzl.la/20jwSoU");
									break;

									default:
										open_url("//support.google.com/chrome/answer/3220216");
									break;
								}
							}
							setcookie(bucket, 1, 1);
							onfinish();
						});

						ga_evt_push("Push Notification Deny");
					}
					else{
						onfinish();
					}
				break;

				default:
					onfinish();
				break;
			}
		});
	}
	else{
		onfinish();
	}
}
	// 以 FID 向 FCM 註冊並上傳（FID 輪替由 SDK 於 register() 時處理，經 onRegistered 送來）
	function hj_fcm_fid_register(onfinish){
		let finished = false, timer, finish = function(){
			if(finished) return;
			finished = true;
			clearTimeout(timer);
			onfinish();
		};
		// onRegistered 遲遲未回呼時不卡住呼叫端
		timer = setTimeout(finish, 8000);
		hj_fcm_legacy_token().then((old_token) => {
			return hj_fcm_messaging().then(({fm, m}) => {
				let uploaded = false, unsubscribe = fm.onRegistered(m, (fid) => {
					if(uploaded || !fid) return;
					uploaded = true;
					unsubscribe();
					// 同一 FID、同一帳號 7 天內上傳過且沒有舊 token 要作廢：不重傳（每次載入頁面都會觸發）
					if(!old_token && hj_fcm_ls(HJ_FCM_UPLOADED)==fid+"|"+(window.hj_username || "")+"|"+Math.floor(Date.now()/HJ_FCM_REUPLOAD)){
						finish();
						return;
					}
					hj_fcm_register(fid, old_token, finish);
				});
				return fm.register(m, {vapidKey: HJ_FCM_VAPID_KEY});
			});
		}).catch(finish);
	}

	// localStorage 讀寫（無痕模式等無法使用時回傳 null、不寫入）
	function hj_fcm_ls(key, value){
		try{
			if(value===undefined) return localStorage.getItem(key);
			localStorage.setItem(key, value);
		}
		catch(e){}
		return null;
	}

	// 改用 FID 前的 FCM token：第一次遷移時取出後 deleteToken() 在 FCM 端作廢（topic 與個別推播都不會重複），
	// 並交給伺服器（old_fcmtoken）標記 revoked。HJ_FCM_MIGRATED 為 "1" 表示已完成，其他值為已在 FCM 端作廢、
	// 但伺服器還沒確認的舊 token（上傳成功才改成 "1"）；取不到 token（離線等）時不記錄，下次重試
	function hj_fcm_legacy_token(){
		let state = hj_fcm_ls(HJ_FCM_MIGRATED);
		if(state) return Promise.resolve(state==="1" ? "" : state);
		let m = firebase.messaging();
		return m.getToken({vapidKey: HJ_FCM_VAPID_KEY}).then((token) => {
			if(!token){
				hj_fcm_ls(HJ_FCM_MIGRATED, "1");
				return "";
			}
			// 作廢失敗時不記錄：伺服器仍會標記 revoked，下次再試 deleteToken()
			return m.deleteToken().then(() => {
				hj_fcm_ls(HJ_FCM_MIGRATED, token);
				return token;
			}, () => token);
		}).catch(() => "");
	}

	function hj_fcm_register(fid, old_token, onfinish){
		console.log("FCM FID: "+fid);
		let key = fid+"|"+(window.hj_username || "")+"|"+Math.floor(Date.now()/HJ_FCM_REUPLOAD);
		return hj_update({
			action: "fcm_register",
			fcmtoken: fid,
			type: "fid",
			old_fcmtoken: old_token || "",
			on_mobile: +is_touch_device()
		}).done((r) => {
			// 伺服器一律回 HTTP 200，寫入失敗時回 {"Status":0}：要 Status 為 1 才記錄（失敗時下次載入頁面重傳）
			if(!r || r.Status!=1) return;
			hj_fcm_ls(HJ_FCM_UPLOADED, key);
			if(old_token && hj_fcm_ls(HJ_FCM_MIGRATED)===old_token) hj_fcm_ls(HJ_FCM_MIGRATED, "1");
		}).then(onfinish).fail(onfinish);
	}

// 載入中狀態，最長 8 秒自動解除
// 用獨立計時器，不佔用 body 的動畫佇列（避免延後 $("html,body").animate 捲動）
var hj_loading_timer;
function hj_loading(on){
	clearTimeout(hj_loading_timer);
	if(on===false){
		$("body").removeClass("loading");
	}
	else{
		$("body").addClass("loading");
		hj_loading_timer = setTimeout(function(){
			$("body").removeClass("loading");
		}, 8000);
	}
}

function hj_href(url){
	window.stop();
	hj_loading();
	url = url || "d";
	url = (url.indexOf("//")<0 ? location.origin+"/" : "")+url;
	top.location.href = url;
}
	function hj_go_href(uri){
		hj_href("//go.hearty.me/"+uri);
	}

function post_font(font_id){
	font_id = font_id || getcookie("hearty_post_font") || "";

	let fonts = [
		"openhuninn", // 0
		"taipeisans", // 1
		"openhuninn", // 2 (空號)
		"jinxuan", // 3
		"cream", // 4
		"wenkai", // 5
		"yozai", // 6
		"naikai", // 7
		"jasonwriting2", // 8
		"jasonwriting1", // 9
		"jasonwriting4", // 10
		"jasonwriting5", // 11
		"jasonwriting6", // 12
		"kurewa", // 13
		"nanifont", // 14
		"pop-gothic", // 15
		"starlovepencil", // 16
		"genyo", // 17
		"huiwen", // 18
		"ipencrane", // 19
		"lisu", // 20
		"yankai", // 21
		"weibei", // 22

		// 以下停用
		"jasonwriting3", // 23
		"caramel", // 24
		"bakudai", // 25
		"wind", // 26
		"fist", // 27
		"lihsianti", // 28
		"oyeh", // 29
		"liao", // 30
		"drechi" // 31
	];

	if(!font_id) return fonts;
	else font_id = parseInt(font_id);

	let font = fonts[font_id];
	if(!font){
		return false;
	}
	else{
		$("body").attr("data-font", font);
		setcookie("hearty_post_font", font_id, 90);
		return _h("a-fonts-"+font_id);
	}
}

// 定位：經緯度（約 1.1 公里精度），快取於 localStorage: hearty_gps（24 小時）；天氣由後端於新增日記時查詢
function hearty_gps_cache(){
	try{
		var gps = JSON.parse(localStorage.getItem("hearty_gps"));
		if(gps && Date.now()-gps.t<864e5) return gps;
	}catch(e){}
	return null;
}

var hearty_gps_pending = null, // 進行中的定位，避免重複請求
	hearty_gps_state = ""; // 定位授權狀態：granted / prompt / denied（瀏覽器不支援查詢時為空值）

// 回傳 promise，resolve 時帶入 {latitude, longitude, t}；refresh 為真時略過快取
// 定位逾時 8 秒（不含使用者回應授權視窗的時間），整體上限 20 秒（防止授權視窗被關閉而不回呼）
function hearty_gps(refresh){
	var gps = !refresh && hearty_gps_cache();
	if(gps) return $.Deferred().resolve(gps).promise();
	if(hearty_gps_pending) return hearty_gps_pending;

	var d = $.Deferred(), timer = setTimeout(d.reject, 20000);
	hearty_gps_pending = d.promise();
	d.always(function(){
		clearTimeout(timer);
		hearty_gps_pending = null;
	});

	if(!navigator.geolocation) d.reject();
	else navigator.geolocation.getCurrentPosition(function(pos){
		gps = {
			latitude: +pos.coords.latitude.toFixed(2),
			longitude: +pos.coords.longitude.toFixed(2),
			t: Date.now()
		};
		try{localStorage.setItem("hearty_gps", JSON.stringify(gps));}catch(e){}
		d.resolve(gps);
	}, d.reject, {
		enableHighAccuracy: false, // 查天氣只需城市等級精度
		maximumAge: 18e5, // 30 分鐘內的裝置定位結果可沿用
		timeout: 8000
	});

	return hearty_gps_pending;
}

// 記錄授權狀態；已授權時於背景更新位置（不呼叫後端），新增日記時即可直接使用
if(navigator.permissions && navigator.permissions.query && navigator.geolocation)
	navigator.permissions.query({name: "geolocation"}).then(function(status){
		(status.onchange = function(){
			hearty_gps_state = this.state;
			if(this.state=="granted") hearty_gps(true);
		}).call(status);
	}).catch($.noop);

// Passkey (plans/passkey-web.md)：登入頁、帳號頁共用；App 原生橋接也集中在這裡
// App 版號 (Hearty_iOS/2.5.11.8.1、Hearty_macOS/2.612.25.1、官網 dmg 版 Hearty_macOS_dmg/2.612.25.1)，非 App 回傳空字串
function hj_app_version(){
	let m = (navigator.userAgent || "").match(/Hearty_(?:iOS|Android|macOS(?:_dmg)?)\/([\d.]+)/);
	return m ? m[1] : "";
}
// 版號逐段比較數字 (2.5.11.8.1 < 2.6 <= 2.6.0.1 < 2.10)
function hj_version_gte(v, min){
	let a = (v || "").split("."), b = (min || "").split(".");
	for(let i=0; i<Math.max(a.length, b.length); i++){
		let x = parseInt(a[i]) || 0, y = parseInt(b[i]) || 0;
		if(x!=y) return x>y;
	}
	return true;
}
// App 原生橋接 (Android: window.hj_PasskeyInterface (WebMessageListener); iOS: webkit.messageHandlers.hj_PasskeyInterface)
// 兩者都只在 hearty.me 網域注入；Android 須有 postMessage（舊版 App 無此介面）
function hj_passkey_bridge(){
	let a = window.hj_PasskeyInterface;
	if(a && typeof a.postMessage=="function") return a;
	return (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.hj_PasskeyInterface) || null;
}
// 是否可使用 Passkey：所有 App 皆已強制更新為內建 Passkey 橋接，不分平台與版本
function hj_passkey_supported(){
	return !!hj_passkey_bridge() || !!window.PublicKeyCredential;
}
// 支援自動填入 (Conditional UI)：瀏覽器與 App 皆由 isConditionalMediationAvailable() 判斷
// App 內：Android 2.611.47+ 開啟 WebView 的 WebAuthn、iOS 依 WKWebView 支援；不支援時回傳 false，登入框照舊
function hj_passkey_conditional_available(){
	let pk = window.PublicKeyCredential;
	if(!hj_passkey_supported() || !pk || typeof pk.isConditionalMediationAvailable!="function") return Promise.resolve(false);
	return pk.isConditionalMediationAvailable().catch(function(){ return false; });
}

function hj_b64url_buf(s){
	s = (s || "").replace(/-/g, "+").replace(/_/g, "/");
	let bin = atob(s+"===".slice((s.length+3)%4)), a = new Uint8Array(bin.length);
	for(let i=0; i<bin.length; i++) a[i] = bin.charCodeAt(i);
	return a.buffer;
}
function hj_buf_b64url(buf){
	let a = new Uint8Array(buf), s = "";
	for(let i=0; i<a.length; i++) s += String.fromCharCode(a[i]);
	return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// 登入／確認身分：輸入伺服器的 JSON options，輸出 WebAuthn JSON (Promise)
function hj_passkey_get(o, signal, conditional){
	if(hj_passkey_bridge() && !conditional) return hj_passkey_native("get", o);

	let pk = window.PublicKeyCredential, publicKey;
	try{
		publicKey = pk.parseRequestOptionsFromJSON ? pk.parseRequestOptionsFromJSON(o) : $.extend({}, o, {
			challenge: hj_b64url_buf(o.challenge),
			allowCredentials: (o.allowCredentials || []).map(function(c){ return $.extend({}, c, {id: hj_b64url_buf(c.id)}); })
		});
	}
	catch(e){
		return Promise.reject(e);
	}
	let req = {publicKey: publicKey};
	if(signal) req.signal = signal;
	if(conditional) req.mediation = "conditional";
	return navigator.credentials.get(req).then(hj_passkey_json);
}
// 建立：輸入伺服器的 JSON options，輸出 WebAuthn JSON (Promise)
function hj_passkey_create(o){
	if(hj_passkey_bridge()) return hj_passkey_native("create", o);

	let pk = window.PublicKeyCredential, publicKey;
	try{
		publicKey = pk.parseCreationOptionsFromJSON ? pk.parseCreationOptionsFromJSON(o) : $.extend(true, {}, o, {
			challenge: hj_b64url_buf(o.challenge),
			user: $.extend({}, o.user, {id: hj_b64url_buf(o.user.id)}),
			excludeCredentials: (o.excludeCredentials || []).map(function(c){ return $.extend({}, c, {id: hj_b64url_buf(c.id)}); })
		});
	}
	catch(e){
		return Promise.reject(e);
	}
	return navigator.credentials.create({publicKey: publicKey}).then(hj_passkey_json);
}
	// PublicKeyCredential → WebAuthn JSON (toJSON() 不可用時自行編碼)
	function hj_passkey_json(c){
		if(!c) throw new DOMException("", "NotAllowedError");
		try{
			if(typeof c.toJSON=="function") return c.toJSON();
		}
		catch(e){}

		let r = c.response, j = {
			id: c.id, 
			rawId: hj_buf_b64url(c.rawId), 
			type: c.type, 
			response: {clientDataJSON: hj_buf_b64url(r.clientDataJSON)}, 
			clientExtensionResults: typeof c.getClientExtensionResults=="function" ? c.getClientExtensionResults() : {}
		};
		if(r.attestationObject){
			j.response.attestationObject = hj_buf_b64url(r.attestationObject);
			j.response.transports = typeof r.getTransports=="function" ? r.getTransports() : [];
		}
		else{
			j.response.authenticatorData = hj_buf_b64url(r.authenticatorData);
			j.response.signature = hj_buf_b64url(r.signature);
			j.response.userHandle = r.userHandle ? hj_buf_b64url(r.userHandle) : null;
		}
		return j;
	}
	// App 原生橋接（postMessage）：
	// 送出 {command:"get"|"create", request:<options JSON 字串>, callbackId}
	// 回覆 {callbackId, ok:true, credential:<WebAuthn JSON>} 或 {callbackId, ok:false, error:"NotAllowedError"|...}
	// - Android：postMessage 須傳字串，回覆經 hj_PasskeyInterface.onmessage
	// - iOS：WKScriptMessageHandlerWithReply，postMessage 回傳 Promise
	var hj_passkey_callbacks = {};
	function hj_passkey_native(command, request){
		return new Promise(function(resolve, reject){
			let id = "pk"+Date.now()+Math.random().toString(36).slice(2), 
				json = JSON.stringify(request);
			hj_passkey_callbacks[id] = function(r){
				delete hj_passkey_callbacks[id];
				try{
					if(typeof r=="string") r = JSON.parse(r);
				}
				catch(e){
					r = null;
				}
				if(r && r.ok) resolve(typeof r.credential=="string" ? JSON.parse(r.credential) : r.credential);
				else reject(new DOMException("", (r && r.error) || "NotAllowedError"));
			};
			try{
				let msg = {command: command, request: json, callbackId: id},
					a = window.hj_PasskeyInterface;
				// Android
				if(a && typeof a.postMessage=="function"){
					a.onmessage = function(e){
						let r;
						try{
							r = JSON.parse(e.data);
						}
						catch(err){
							return;
						}
						if(r && r.callbackId) hj_passkey_callback(r.callbackId, r);
					};
					a.postMessage(JSON.stringify(msg));
				}
				// iOS
				else{
					let p = window.webkit.messageHandlers.hj_PasskeyInterface.postMessage(msg);
					if(p && typeof p.then=="function") p.then(function(r){
						hj_passkey_callback(id, r);
					}, function(){
						hj_passkey_callback(id, {ok: false, error: "NotAllowedError"});
					});
				}
			}
			catch(e){
				delete hj_passkey_callbacks[id];
				reject(e);
			}
		});
	}
	function hj_passkey_callback(id, r){
		if(hj_passkey_callbacks[id]) hj_passkey_callbacks[id](r);
	}
// 通知密碼管理器 (signalUnknownCredential / signalAllAcceptedCredentials / signalCurrentUserDetails)；不支援時略過
function hj_passkey_signal(method, data){
	try{
		let pk = window.PublicKeyCredential;
		if(pk && typeof pk[method]=="function") pk[method](data).catch($.noop);
	}
	catch(e){}
}

// App 生物辨識鎖橋接 (hj_AppLockInterface)：App 注入才有，舊版 App、網頁、macOS App 沒有
// 送出 {command:"status"|"enable"|"disable"|"lock", callbackId}
// 回覆 {callbackId, ok, enabled, available, type:"faceID"|"touchID"|"opticID"|"biometric"|"passcode"|"windowsHello"|"none", canLock?, error?}
// - Android：postMessage 須傳字串，回覆經 hj_AppLockInterface.onmessage
// - iOS：WKScriptMessageHandlerWithReply，postMessage 回傳 Promise
// - canLock：App 支援 lock 指令；沒有此欄位的舊版 App 一律視為沒有 App 鎖 (applock_status 回 null)
// 設定以 App 為準 (屬於這台裝置)，不存網頁端；設定入口只在帳號頁 (account.js applock_edit)
function applock_bridge(){
	return window.hj_AppLockInterface || window.webkit?.messageHandlers?.hj_AppLockInterface;
}
var applock_callbacks = {}; // Android onmessage 依 callbackId 找回對應的 Promise
// 一定會 resolve：沒有橋接、失敗、App 未回覆 (3 秒逾時) 時回 {ok:false, error}
function applock_native(command){
	return new Promise(function(resolve){
		let id = "al"+Date.now()+Math.random().toString(36).slice(2),
			a = applock_bridge(),
			done = function(r){
				if(!applock_callbacks[id]) return;
				delete applock_callbacks[id];
				clearTimeout(timer);
				resolve(r || {ok: false, error: "NotAllowedError"});
			},
			timer = setTimeout(function(){
				done({ok: false, error: "Timeout"});
			}, command=="enable" ? 120000 : 3000); // enable 須等用戶完成驗證
		applock_callbacks[id] = done;
		try{
			let msg = {command: command, callbackId: id};
			// Android：傳字串，回覆經 onmessage
			if(a===window.hj_AppLockInterface){
				a.onmessage = function(e){
					try{
						let r = JSON.parse(e.data);
						applock_callbacks[r.callbackId]?.(r);
					}
					catch(err){}
				};
				a.postMessage(JSON.stringify(msg));
			}
			// iOS：postMessage 回傳 Promise (沒有橋接時 a 為 undefined，丟出例外)
			else a.postMessage(msg).then(done, function(){
				done();
			});
		}
		catch(e){
			done();
		}
	});
}
// 目前狀態 (每次重新向 App 查詢，帳號頁變更後回到日記頁也是最新)；沒有橋接、舊版 App (沒有 canLock)、查詢失敗時回 null
function applock_status(){
	return applock_native("status").then(function(r){
		return r.ok && r.canLock ? r : null;
	});
}
// 解鎖方式名稱 (a-applock-5～9、13)，用於 %t
function applock_type_name(r){
	let type = {faceID: 5, touchID: 6, opticID: 7, biometric: 8, passcode: 9, windowsHello: 13}[r.type];
	return type ? _h("a-applock-"+type) : "";
}
