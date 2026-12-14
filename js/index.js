"use strict";

home_init();

function home_init(){
	// 禁止嵌入 (同時確保療癒商城跳轉登入頁時，不會被嵌入)
	if(window.top!=window.self) top.location.href=self.location.href;

	$(function(){
		browser_check();
		os_targeting();
		language_switch("init");
		hj_localize_cn();
		document.title = _h("i-title-1")+" | 💝 Hearty Journal 溫度日記";

		// PWA
		if(typeof a2hs_init=="function") a2hs_init();

		// Passkey：不支援的環境移除按鈕 (須在 box() 之前)
		passkey_init();

		// 帳號記憶
		var account = getcookie("hearty_account") || getUrlPara("account") || "";
		if(!!account){
			$("#account").val(account); $(".toggler").removeClass("off");
			box("signin");
		}
		else{
			box("signup");
		}

		// Email 認證 & 重設密碼
		var verified = getUrlPara("verified"),
			reset = getUrlPara("reset"),
			app = getUrlPara("app"),
			ref = getUrlPara("ref"),
			err = getUrlPara("err"),
			song = getUrlPara("song");

		// 來自 Email 驗證所跳轉 (1、2：成功；3、其他：失敗並晃動)
		if(!!verified){
			var v = parseInt(verified);
			if(v!=1 && v!=2) shake($(".authform"));
			authbox(true); box("signin");
			toast(_h("i-email-"+(v>=1 && v<=3 ? v-1 : 3)));
		}
		// 來自重設密碼所跳轉
		else if(!!reset){
			if(reset=="1"){
				authbox(true); box("signin");
				toast(_h("i-reset-1"));
				$("#account").val(getUrlPara("account") || "");
				$("#password").val(getUrlPara("token") || "");
				signin("profile");
			}
			else{
				toast(_h("i-reset-2"));
				shake($(".authform"));
			} 
			history.replaceState({}, document.title, location.pathname);
		}
		// 來自推薦連結所跳轉
		else if(!!ref && !app){
			authbox(true);
			box("signup");
			toast(_h("i-ref-0", {$user: ref}));
		}
		// 錯誤頁面
		else if(!!err){
			msg(_h("i-404"));
		}
		// 溫度主題曲
		else if(!!song){
			soundtrack(!0);
		}

		// 重置密碼、Email 認證 Cookie (3分鐘)
		var revoke = Number(getcookie("hearty_reset_suspended"));
		if(revoke>timestamping()) reset_suspended(!0, revoke);

		revoke = Number(getcookie("hearty_email_verification_suspended"));
		if(revoke>timestamping()) email_verification_suspended(!0, revoke);

		if(/(sign(in|up)|apply)/.test(location.hash.substring(1))){
			$("body").css("overflow-y", "hidden");
			authbox(true);
			// box("signin");
		}

		$(".chat_btn").on("click", chat_notice);

		// 12月自動換聖誕版 Logo (檔名加 .xmas)
		if(new Date().getMonth()==11){
			$("img[data-xmas]").attr("src", function(i, src){
				return (src||"").replace(/(\.[^.]*)$/, ".xmas$1");
			});
		}

		// 防堵中共網軍
		if(!!getcookie("hearty_ccp_sucks")) top.location.href = "//supr.link/Ih6o1";
	});
}

function os_targeting(){
	var os = check_hjapp();
	// 刪除非 iOS 鈕 (Apple 政策)、在 App 上隱藏所有下載鈕
	if(!!os) $(".non-"+os+"app,[data-os]").remove();
	// 桌面捷徑、App 上隱藏所有下載鈕
	else if(check_hjpwa()) $("[data-os='Windows'],[data-os='Macintosh']").remove();

	// 依照各平台顯示對應下載鈕
	os = check_OS(); $("[data-os]").hide();
	if(os=="Macintosh")
		$("[data-os='"+(["Chrome","Edg"].indexOf(check_browser())>=0 ? os : "default")+"']").show();
	else
		$("[data-os='"+(/iOS|Android|Windows/.test(os) ? os : "default")+"']").show();
}

function browser_check(check){
	if(check){
		if(!navigator.cookieEnabled){
			alertify.set({labels: {ok: '<i class="fas fa-question-circle"></i> '+_h("i-cookie-1"), cancel: _h("i-no-0")}, buttonReverse: !1});
			alertify.confirm('<i class="fab fa-chrome"></i> '+_h("i-cookie-0"), function(e){
				if(e){
					var u = "bit.ly/3wYJCWN"; // Chrome cookie
					switch(check_browser()){
						case "Safari":
							u = "apple.co/2"+(check_OS("iOS") ? "sjnDZh" : "HEqQb9");
						break;

						case "Firefox":
							u = "mzl.la/1BAQKUb";
						break;

						case "OPR":
						case "Opera":
							u = "help.opera.com/web-preferences/#cookies";
						break;
					}
					open_url("//"+u);
				}
			});
			return true;
		}

		hj_ip().then(function(d){
			var cc = d.loc||"", 
				$cookies = $(".cookies");
			$("body").attr({
				"data-ip": d.ip||"", 
				"data-cc": cc
			});

			// Cookie 同意
			if(!getcookie("hearty_cookies") && [
				"BE","BG","CZ","DK","DE","EE","IE","EL","ES","FR","HR","IT","CY","LV","LT","LU","HU","MT","NL","AT","PL","PT","RO","SI","SK","FI","SE"
			].indexOf(cc)>=0){
				$cookies.removeClass("hide").on("click", function(){
					$(this).remove();
				});
				setcookie("hearty_cookies", 1, 365);
			}
			else{
				$cookies.remove();
			}

			if(cc=="CN"){
				msg('<i class="fal fa-info-circle"></i> 在中国 🇨🇳，需「<i class="fal fa-swimming-pool"></i> 用魔法」才能使用完整功能');
			}
		});

		if((window.attachEvent && !window.addEventListener) || !("values" in Object)) alert(_h("i-browser-0"));
		else if(["Edge","Trident","MSIE"].indexOf(check_browser())>-1) alert(_h("i-browser-1"));
		else return true;
		return false;
	}
	else{
		leave_InAppBrowser();
		if(!browser_check(true))
			window.open(check_OS("Android") ? "market://details?id=com.android.chrome" : "//google.c"+(hj_lang_zhcn()?"n":"om")+"/chrome", "_blank");
	}
}

/* iPad 背景相容
function background_ipad(){
	if(/iPad/.test((navigator.userAgent||"")))
		$(".home_cover").css({"background-attachment": "scroll"});
}
*/

// 登入
function signin(para){
	var $a = $("#account"),
		$p = $("#password"),
		account = $a.val().toLowerCase();

	if(account.length<3) return auth_error(_h("i-signin-2"), $a);
	if($p.val().length<6) return auth_error(_h("i-signin-8"), $p);

	hj_update_ts(auth_meta({
		action: "signin",
		account: account,
		password: $p.val()
	})).then(function(r){
		switch(r["Status"]){
			case 1:
				signin_success(r["Values"], account, para);
			break;

			case 2:
				auth_error(_h("i-signin-"+(account.indexOf("@")<0 ? 3 : 4), {$user: account}), $a);
			break;

			case 3:
				auth_error(_h("i-signin-5", {$user: account}));
				msg(_h("i-signin-6", {$user: account}));
			break;

			case 8:
				ts_failed();
			break;

			default:
				auth_error(_h("i-signin-7"), $p.val(""));
			break;
		}
	}).fail(function(){
		msg();
	});
}
	// 登入成功 (登入、註冊後直接登入共用)：記憶帳號、事件追蹤並跳轉
	function signin_success(val, account, para){
		$("#signin").hide(); $(".loading-bars").show();
		$(".passkey_signin").remove(); passkey_conditional(false);

		// Cookie 記憶
		setcookie("hearty_account", $("a.toggler").hasClass("off") ? "" : account, 90);

		// 登入後跳轉
		toast(_h("i-signin-1", {$user: account}));
		$("body").css({cursor: "wait"});

		mp_identify(val, {"$last_login": new Date()});
		ga_evt_push("Sign In", {
			event_category: "Auth", 
			event_label: "Sign In"
		});

		var r = getUrlPara("r");
		location.assign(
			!!window.via_API ? Return_URL+(Return_URL.indexOf("?")<0 ? "?" : "&")+"Hearty_Signin="+val["token_signin"] : // 網址帶 Token 參數
			!!r ? htmlspecialchars(r).replace("？", "?").replace(/＆/g, "&") :
			para=="profile" ? "/account?pc=1" : // 導至 profile
			"/"+val["username"]+(para=="first" ? "?first=1" : "") // first：需要導覽
		);
	}
	// 登入紀錄所需資料 (登入、註冊後直接登入共用)
	function auth_meta(d){
		var $b = $("body");
		return $.extend(d, {
			ip: $b.attr("data-ip") || "",
			cc: $b.attr("data-cc") || "",
			app: +(!!check_hjapp() || check_hjpwa()),
			via_API: !!window.via_API // 透過 API
		});
	}
	// Mixpanel 識別用戶
	function mp_identify(val, people){
		if(typeof mixpanel=="undefined") return;
		mixpanel.identify(val["user_id"]);
		mixpanel.people.set($.extend({
			"$username": val["username"],
			"$email": val["email"]
		}, people));
	}
	function signin_viaapi(client){
		if(!!client){
			$(function(){
				toast(_h("i-signin-9", {$client: client}));
				authbox(true);
			});
		}
	}

// Passkey 登入 (plans/passkey-web.md)：不需先填 Hearty ID，以用戶在系統選單選擇的 Passkey 為準
var passkey_state = {ctrl: null, timer: null, busy: false, hinted: false, box: ""};
function passkey_init(){
	if(!hj_passkey_supported()) $(".passkey_signin").remove();
}
function signin_passkey(para){
	if(passkey_state.busy) return;
	passkey_state.busy = true;
	passkey_conditional(false);

	Promise.resolve(hj_update({action: "passkey_signin_options"})).then(function(r){
		if(r["Status"]!=1) throw new Error("passkey_signin_options");
		return hj_passkey_get(r["Values"]);
	}).then(function(cred){
		return passkey_submit(cred, para);
	}).catch(passkey_error).finally(function(){
		passkey_state.busy = false;
	});
}
	// 送出 assertion：1 成功; 2 Passkey 已移除; 3 停權; 6 逾時; 其他 失敗
	function passkey_submit(cred, para){
		return Promise.resolve(hj_update(auth_meta({
			action: "passkey_signin",
			credential: JSON.stringify(cred)
		}))).then(function(r){
			switch(+r["Status"]){
				case 1:
					ga_evt_push("Passkey Sign In", {
						event_category: "Auth", 
						event_label: "Passkey"
					});
					signin_success(r["Values"], r["Values"]["username"], para);
				break;

				case 2:
					hj_passkey_signal("signalUnknownCredential", {rpId: location.hostname, credentialId: cred.id});
					auth_error(_h("i-passkey-3"));
				break;

				case 3:
					auth_error(_h("i-passkey-6"));
				break;

				case 6:
					auth_error(_h("i-passkey-4"));
				break;

				default:
					auth_error(_h("i-passkey-5"));
			}
		});
	}
	// 用戶取消或此裝置沒有 Passkey：不當成錯誤，每次開啟頁面最多提示一次
	function passkey_error(e){
		let n = e && e.name;
		if(n=="AbortError") return;
		if(n=="NotAllowedError"){
			if(!passkey_state.hinted){
				passkey_state.hinted = true;
				toast(_h("i-passkey-2"));
			}
			return;
		}
		auth_error(_h("i-passkey-5"));
	}
	// 自動填入 (Conditional UI)：登入框顯示時啟動，切換到註冊／重設密碼、按下按鈕或登入成功時中止；challenge 逾時前重新取得
	function passkey_conditional(on){
		clearTimeout(passkey_state.timer);
		if(passkey_state.ctrl){
			passkey_state.ctrl.abort();
			passkey_state.ctrl = null;
		}
		if(!on) return;

		hj_passkey_conditional_available().then(function(ok){
			// 僅在登入框開啟且為登入模式時取得 challenge (避免首頁訪客都產生 challenge)
			if(!ok || passkey_state.busy || passkey_state.box!="signin" || !$(".passkey_signin").length || !$(".home_signin").is(":visible")) return;
			return Promise.resolve(hj_update({action: "passkey_signin_options"})).then(function(r){
				if(r["Status"]!=1 || passkey_state.ctrl) return;
				let ctrl = passkey_state.ctrl = new AbortController();
				passkey_state.timer = setTimeout(function(){
					if(passkey_state.ctrl===ctrl) passkey_conditional(true);
				}, Math.max(60, (r["Values"]["timeout"] || 300000)/1000-20)*1000);

				return hj_passkey_get(r["Values"], ctrl.signal, true).then(function(cred){
					if(passkey_state.ctrl!==ctrl) return;
					clearTimeout(passkey_state.timer);
					passkey_state.ctrl = null;
					passkey_state.busy = true;
					return passkey_submit(cred).finally(function(){
						passkey_state.busy = false;
					});
				});
			});
		}).catch(function(e){
			if(e && e.name=="NotAllowedError") return; // 自動填入選單關閉
			if(e && e.name!="AbortError") console.warn(e);
		});
	}

// 註冊
function signup(){
	var $a = $("#account"), 
		// 移除 @及隨後字串，避免 ID 誤填為 Email
		account = $a.val().split('@')[0].toLowerCase().replace(/[^a-z0-9]/gi, "");
	$a.val(account);

	// 防呆機制 (避免 ID 誤填為 Email)
	// .replace(/((g(|oogle)|y(|7)|hot|fox|live|zoho|proton|rocket)mail|outlook|msn|live|passport|aol|ya(hoo|ndex)|qq|1(26|63)|icloud|mac|me)(com([a-z]{2}|)|[a-z]{2})/gi, "")

	var $e = $("#email"), 
		$p = $("#password"), 
		$p2 = $("#password2"), 
		email = $e.val().toLowerCase().replace(/\s+/g, ''), 
		email_domain = email.split("@").pop(), 
		password = $p.val(), 
		password2 = $p2.val(), 
		// nickname = $('#nickname').val(), 
		// gender = isNaN($("input[name=gender]:checked").val()) ? 0 : $("input[name=gender]:checked").val(), 
		referrer = getUrlPara("ref") || "", 
		referral = document.referrer || "",
		timezone = window.Intl?.DateTimeFormat().resolvedOptions().timeZone || "Asia/Taipei";

	if(!isNaN(account)) return auth_error(_h("i-signup-0"), $a);
	else if(account.length<4 || account.length>20) return auth_error(_h("i-signup-1"), $a);
	else if(email.length<6 || !/@/.test(email)) return auth_error(_h("i-signup-2"), $e);
	else if(/relay\.firefox|nien\.co|heart/.test(email_domain)||email_domain=="email.com") return auth_error(_h("i-signup-3"), $e.val(""));
	else if(password.length<6 || password.length>20){
		$p2.val("");
		return auth_error(_h("i-signup-4"), $p.val(""));
	}
	else if(password!=password2){
		$p2.val("");
		return auth_error(_h("i-signup-5"), $p.val(""));
	}
	// 不建議使用 Yahoo! 信箱
	else if(/yahoo\.co/.test(email_domain) && !confirm(_h("i-signup-6"))){
		return;
	}
	// 網軍 Email
	else if(/chaobang\.cc|kltdr\.com/.test(email_domain)){

		// 回傳檢舉
		// forms.gle/LDSjDMsxAaqc8Th58
		gform_post("1FAIpQLSfQd9LCzscTxKktRS21I3NoIpkguHd6pti5U04CSarieL5QLg", {
			"emailAddress": email, 
			"entry.527303026": "🇨🇳 中共網軍", 
			"entry.355700800": "註冊", 
			"entry.1592095357": email, 
			"entry.1259076046": today(8), 
			"entry.124585191": check_browser()+", "+check_OS()
		});

		setcookie("hearty_ccp_sucks", 1, 7); // 標記為網軍

		top.location.href = "//supr.link/Ih6o1";
		return;
	}

	// 避免檢查期間重複送出
	if(signup.busy) return;
	signup.busy = true;

	// 是否為拋棄式信箱（非同步，避免註冊瞬間卡住畫面；API 失敗或逾時則略過）
	$.ajax({
		url: "//api.usercheck.com/domain/"+email_domain, 
		// headers: {Authorization: "Bearer m6MHxfLy2tU1Ro9Y0laS0WQy3GZg7Vfm"}, 
		type: "GET", 
		crossDomain: true, 
		dataType: "json", 
		timeout: 2000
	}).always(function(r, status){
		if(status=="success" && r?.disposable==true){
			signup.busy = false;
			auth_error(_h("i-signup-14"), $e.val(""));
			return;
		}
		signup_submit();
	});

	function signup_submit(){
		// referrer 暫存 Cookie
		var saved = getcookie("hearty_referrer");
		if(!saved && !!referrer) setcookie("hearty_referrer", referrer, 90);
		else if(!!saved && !referrer) referrer = saved;

		// 註冊成功即直接登入，登入紀錄所需資料同 signin()
		hj_update_ts(auth_meta({
			action: "signup",
			account: account,
			email: email,
			password: password,
			// nickname: nickname,
			// gender: gender,
			language: $(".language").val()||0,
			timezone: timezone,
			referrer: referrer,
			referral: referral
		})).then(function(r){
			switch(r["Status"]){
				case 0:
					msg(_h("i-signup-7"));
					$a[0]?.focus();
				break;

				case 1:
					var val = r["Values"];
					if(!val["verification"]){ // if(val["verification"]=="1"){
						alertify.success(_h("i-signup-9", {$user: account})); // 發信失敗
					}
					else{
						alert(_h("i-signup-8", {$user: account}));
						email_verification_suspended(!0);
					}

					$("a.toggler").removeClass("off");
					box("signin");

					mp_identify(val, {"$created": new Date()});

					ga_evt_push("Sign Up", {
						event_category: "Auth", 
						event_label: "Sign Up"
					});
					fb_evt_push("CompleteRegistration");
					oa_evt_push("registration_completed", "customer_action");
					ln_evt_push("CompleteRegistration");
					ga_evt_push("conversion", {send_to: "AW-1027812032/VU59COmFmNIBEMDVjOoD"});

					// 後端已直接登入：稍候再跳轉，讓上方轉換事件送出
					setTimeout(function(){
						signin_success(val, account, "first");
					}, 500);
				break;

				case 2:
					box("signin");
					auth_error(_h("i-signup-10"), $a);
				break;

				case 3:
					box("signin");
					auth_error(_h("i-signup-11"), $a.val(email));
				break;

				case 4:
					auth_error(_h("i-signup-12"), $a);
				break;

				case 5:
					auth_error(_h("i-signup-13"), $e);
				break;

				case 9:
					auth_error(_h("i-signup-15"));
					msg();
				break;

				case 8:
					ts_failed();
				break;

				default:
					msg();
				break;
			}
		}).fail(function(){
			msg();
		}).always(function(){
			signup.busy = false;
		});
	}
}

// 密碼重設
function hj_reset(){
	var $a = $("#account"), 
		account = $a.val().toLowerCase();
	if(account.length<3) return auth_error(_h("i-reset-3"), $a);

	hj_update_ts({
		action: "password_reset", 
		account: account
	}).then(function(r){
		switch(r["Status"]){
			case 1:
				reset_suspended(!0);
				var val = r["Values"];
				alert(_h("i-reset-5", {$domain: val["email_domain"]}));

				if(val["email_login_url"].length>0){
					alertify.set({labels: {ok: _h("i-go"), cancel: _h("i-no-0")}, buttonReverse: !1});
					alertify.confirm(_h("i-reset-6", {$url: val["email_login_url"][0]}), function(e){
						if(e) location.href = "//"+val["email_login_url"][1];
						else box("signin");
						toast(_h("i-reset-4"));
					});
				}
			break;

			case 8:
				ts_failed();
			break;

			default:
				auth_error(_h("i-reset-7"), $a);
			break;
		}
	}).fail(function(){
		msg();
	});
}

function authbox(on){
	var $h = $(".home_signin"), 
		$c = $(".content");
	if(on){
		// finish()：避免淡出未完成時 show()，淡出結束後又被隱藏（原 setTimeout fadeIn 也會在快速關閉後把登入框再叫出來）
		$h.finish().show(); $c.hide();
		ts_init();
	}
	else{
		$h.fadeOut(); $c.show();
	}
	passkey_conditional(on && passkey_state.box=="signin");
	$("body").css("overflow-y", on ? "hidden" : "auto");
}

// Cloudflare Turnstile (Managed)
var ts = {id: null, token: "", waiting: [], interactive: false};
function ts_init(){
	if(ts.id!==null || !!window.ts_onload || !window.turnstile_sitekey) return;
	window.ts_onload = function(){
		ts.id = turnstile.render("#captcha", {
			sitekey: turnstile_sitekey, 
			action: "auth", 
			theme: "light", 
			size: "flexible", 
			appearance: "interaction-only", // 需要互動時才顯示
			"refresh-expired": "auto", 
			callback: function(t){
				// 有等待中的請求則直接交付 (一次性)，否則暫存
				var w = ts.waiting.splice(0);
				ts.token = w.length>0 ? "" : t;
				w.forEach(function(f){f(t);});
			}, 
			"expired-callback": function(){
				ts.token = "";
			}, 
			"before-interactive-callback": function(){
				ts.interactive = true;
				toast(_h("i-captcha-1"));
			}, 
			"after-interactive-callback": function(){
				ts.interactive = false;
			}, 
			"error-callback": function(){
				ts.token = "";
				ts.interactive = false;
				ts.waiting.splice(0).forEach(function(f){f("");});
			}
		});
	};
	hj_getScript("//challenges.cloudflare.com/turnstile/v0/api.js?onload=ts_onload&render=explicit");
}
	// 取得 token (一次性)
	// 背景驗證最多等 10秒，逾時回傳空字串由後端拒絕；正在等用戶勾選時不逾時，勾選完成後自動送出
	function ts_token(){
		ts_init();
		if(!!ts.token){
			var t = ts.token; ts.token = "";
			return Promise.resolve(t);
		}
		return new Promise(function(resolve){
			ts.waiting.push(resolve);
			setTimeout(function(){
				if(ts.interactive) return;
				ts.waiting = ts.waiting.filter(function(f){return f!==resolve;});
				resolve("");
			}, 10000);
		});
	}
	// 用過即重新產生
	function ts_reset(){
		ts.token = "";
		ts.interactive = false;
		if(ts.id!==null) turnstile.reset(ts.id);
	}
	// 附帶 Turnstile token 的 hj_update (等待驗證期間重複送出則略過)
	function hj_update_ts(d){
		var dfd = $.Deferred();

		// 需勾選但尚未勾選：彈窗提醒 (送出動作仍保留，勾選完成後自動送出)
		if(ts.interactive) msg('<i class="fal fa-info-circle"></i> '+_h("i-captcha-1"), "", function(){
			shake($("#captcha>div"));
		});

		if(hj_update_ts.busy) return dfd.promise();
		hj_update_ts.busy = true;

		ts_token().then(function(t){
			d["cf_turnstile"] = t;
			hj_update(d).always(function(){
				// 先重新產生 token，供回應後的連續請求使用 (如註冊後自動登入)
				hj_update_ts.busy = false;
				ts_reset();
			}).then(dfd.resolve, dfd.reject);
		});
		return dfd.promise();
	}
	// 後端回傳 8：Turnstile 驗證未通過
	function ts_failed(){
		auth_error(_h("i-captcha-0"));
	}

// 登入/註冊切換
function box(toggle){
	passkey_state.box = toggle;
	var $a = $("#account"), 
		$p = $("#password"), 
		$sup = $(".signup"), 
		$sin = $(".signin"), 
		$res = $(".reset"), 
		$tog_sup = $(".toggle_signup"), 
		$tog_sin = $(".toggle_signin");

	switch(toggle){
		case "signup":
			$tog_sup.css({color: "#fff", background: "#555"});
			$tog_sin.css({color: "#222", background: "transparent"});

			toast(_h("i-box-3"));
			$a.add($p).attr({onkeypress: "press_enter(event,'signup')"});
			$p.attr({autocomplete: "new-password"}); // 密碼管理器：註冊時建議強密碼
			$sup.finish().show(); $sin.add($res).hide("slide"); // finish()：快速切換時，避免 hide("slide") 未完成就 show()，結束後又被隱藏
			passkey_conditional(false);
			password_show(!0);
			if(!!$p.val().length) password2_show(!0);
		break;

		case "signin":
			$tog_sin.css({color: "#fff", background: "#555"});
			$tog_sup.css({color: "#222", background: "transparent"});

			toast(_h("i-box-4"));
			$a.add($p).attr({onkeypress: "press_enter(event,'signin')"});
			$p.attr({autocomplete: "current-password"}); // 密碼管理器：登入時自動填入
			$sup.add($res).hide("slide"); $sin.finish().show();
			passkey_conditional(true);
			password_show(!0); password2_show(!1);
		break;

		case "reset":
			toast(_h("i-box-5"));
			$a.attr({onkeypress: "press_enter(event,'hj_reset')"});
			$sup.add($sin).hide("slide"); $res.finish().show();
			passkey_conditional(false);
			password_show(!1);
		break;
	}

	var title = _h("i-box-"+(toggle=="signup" ? 6 : 7)), 
		maxlength = toggle=="signup" ? 20 : 64, 
		reg = toggle=="signup" ? "/[^a-z0-9]/g" : "/[^a-z0-9_.@-]/g", 
		oninput = "this.value=(this.value||'').toLowerCase().replace("+reg+",'')";

	// 僅在登入框開啟時 focus (authbox 會隱藏 .content)；否則首次開啟、CSS 尚未載入時，focus 會使頁面捲到登入框位置
	if($(".home_signin").is(":visible") && $(".content").is(":hidden")) $a.trigger("focus");

	$a.attr({title: title,
		placeholder: title, 
		maxlength: maxlength, 
		oninput: oninput
	}).parent("td").attr("data-tooltip", title);
}
	function toast(t){
		return $("#status").text(t||"").show();
	}
	// 驗證失敗：表單晃動、顯示訊息並聚焦欄位
	function auth_error(t, $el){
		shake($(".authform"));
		toast(t);
		$el?.[0]?.focus();
	}

function password_reveal($btn){
	let $pwd = $("#password");
	$pwd.add($("#password2")).attr({type: $pwd.attr("type")=="text" ? "password" : "text"});
	$btn.toggleClass("fa-eye fa-eye-slash");
}

function password_show(on, sec){
	var $e = $("#password"+(sec==null ? "" : "2")).parent().parent();
	if(on) $e.finish().css({display: "table-row"}); // finish()：避免 hide("slide") 未完成時顯示，結束後又被隱藏
	else $e.hide("slide");
}
	function password2_show(on){
		password_show(on, !0);
	}

// Email 認證分時限制
function email_verification_suspended(on, revoke){
	if(on) setcookie("hearty_email_verification_suspended", revoke || timestamping()+180, 1);
}

// 密碼重設分時限制
function reset_suspended(on, revoke){
	var $r = $("#reset");
	if(on){
		revoke = revoke || timestamping()+180;
		setcookie("hearty_reset_suspended", revoke, 1);
		window.reset_suspended_timer = Timer(Math.max(0, revoke-timestamping()), $r);

		$r.attr({onclick: "shake($('.authform'))"}).css({cursor: "not-allowed"});
	}
	else{
		$r.attr({onclick: "hj_reset()"}).css({cursor: "pointer"}).text(_h("i-reset-0"));
	}
	$r.toggleClass("pure-button-default pure-button-gray");

	function Timer(duration, display){
		var timer = duration, 
			pad = function(n){return String(Math.floor(n)).padStart(2, "0");};
		return window.setInterval(function(){
			display.text(_h("i-timer", {$min: pad(timer/60), $sec: pad(timer%60)}));
			if(--timer<0){
				window.clearInterval(reset_suspended_timer);
				reset_suspended(!1);
			}
		}, 1000);
	}
}

// 語言
function language_switch(lang, title){
	var $lang = $(".language"), 
		$icon = '<i class="far fa-language" style="font-size:26px"></i> '+_h("i-footer-0")+":<br>";

	// Cookie 及選單同步
	if(lang=="init"){
		lang = parseInt(getcookie("hearty_language"));

		// 為空
		if(isNaN(lang)){
			lang = hj_lang_index(hj_lang());
			setcookie("hearty_language", lang, 730);
		}
		$lang.val(lang).find("[value="+lang+"]").attr("selected", "selected");
	}
	// alert 切換的 DOM
	else if(!lang){
		msg($icon+$lang.prop("outerHTML"), '<i class="fas fa-reply"></i> '+_h("i-back"));
	}
	// 切換
	else{
		setcookie("hearty_language", lang, 730);
		$(".alertify-button-ok").trigger("click");
		msg($icon+_h("i-lang", {$lang: title}));
		location.reload(true);
	}
}

// 範例
function hj_preview(o, url){
	var $b = $("body"), 
		$d = $(".hj_preview"), 
		$i = $d.find("iframe"), 
		evt = "Sample Preview";

	if(o){
		url = url || "//go.hearty.me/hjview";
		if(url!=$i.attr("src")){
			$i.attr({src: url}).on("load", function(){
				$(this).removeClass("loading");
			});
		}
		else{
			$i.removeClass("loading");
		}
		$d.fadeIn();
		$b.css({"overflow-y": "hidden", "touch-action": "none"});
		ga_evt_push(evt);
	}
	else{
		$d.fadeOut();
		$b.css({"overflow-y": "auto", "touch-action": "auto"});
		$i.off("load").addClass("loading");
	}
}
	function hj_video(){
		hj_preview(true, "//www.youtube-nocookie.com/embed/hEALdS4xMQU?playlist=hEALdS4xMQU&loop=1&controls=1&fs=1&modestbranding=1&cc_load_policy=0&rel=0&autoplay=1&playsinline=0");
	}
	function hj_reviews(){
		hj_preview(true, "//go.hearty.me/hjreviews");
	}

// 播放器
function soundtrack(on){
	var s = "Soundtrack", 
		$c = $(".content"), 
		$t = $(".home_soundtrack");

	switch(on){
		case "onplay":
			ga_evt_push(s+" Play");
		break;

		case true:
			if(!$("#harmony").length){
				var t = _h("i-song-0");
				$("<audio>", {
					id: "harmony", 
					preload: "auto", 
					controls: "", 
					controlsList: "nodownload noplaybackrate", 
					loop: "", 
					title: t, 
					html: $("<source>", {
						src: "//cdn.jsdelivr.net/gh/chennien/d.hearty.app@0/docs/wendu.mp3", 
						type: "audio/mpeg"
					}).text(t)
				}).on("play", function(){
					soundtrack("onplay");
				}).prependTo(".home_soundtrack .lyrics>div>div").get(0).volume = 0.6;

				ga_evt_push(s);
			}
			$c.fadeOut();
			$t.fadeIn();
		break;

		default:
			$("body").css("overflow-y", "auto");
			$c.finish().show(); // finish()：避免淡出未完成時 show()，淡出結束後又被隱藏
			$t.fadeOut();
		break;
	}
}

function chat_notice(){
	alertify.set({labels: {ok: '<i class="fas fa-door-open"></i> '+_h("i-signin-0"), cancel: '<i class="fas fa-envelope"></i> '+_h("i-chat-2")}, buttonReverse: false});
	alertify.confirm('<i class="fal fa-info-circle"></i> '+_h("i-chat-1"), function(e){
		if(e){
			authbox(true); box("signup");
		}
		else{
			contact(false);
		}
	});
}
	function contact(v){
		if(!v){
			hcaptcha_init(function(){
				msg($("<div>", {id: "contact"}).prop("outerHTML"), '<i class="fas fa-reply"></i> '+_h("i-back"));
				hcaptcha.render("contact", {
					sitekey: "5ee3e1cd-7bc2-4623-bb21-df1295a52d98", 
					size: "compact", 
					callback: "contact"
				});
			});
		}
		else{
			$("#alertify-ok").trigger("click");

			var m = "z4ibbfah@nien.co";
			alertify.set({labels: {ok: '<i class="fas fa-copy"></i> '+_h("i-copy-0"), cancel: _h("i-no-0")}, buttonReverse: false});
			alertify.prompt('<i class="fal fa-envelope"></i> '+_h("i-chat-3"), function(e){
				if(e){
					hj_copy($("#alertify .alertify-text"));
					msg('<i class="fal fa-copy"></i> '+_h("i-copy-1")+m);
				}
			}, m);

			alertify_input_custom({
				type: "email", 
				inputmode: "none", 
				placeholder: m, 
				onclick: "hj_copy($(this))"
			}, {
				cursor: "copy", 
				"letter-spacing": "1px"
			});
			hj_copy_text(m);
		}
	}

function account_notice(){
	msg('<i class="fal fa-user"></i> '+_h("i-id_notice-0")+'<br><i class="far fa-cloud-upload"></i> '+_h("i-id_notice-1"), '<i class="fas fa-mug-hot"></i> '+_h("i-ok-0"));
}

function hj_intro(){
	// go.hearty.me/hjintro
	open_url("//"+(is_touch_device()?"get":"try")+".hearty.me/?utm_source=web&utm_medium=footer&utm_campaign=home");
}
