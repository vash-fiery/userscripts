// ==UserScript==
// @name        Eruda
// @namespace   VashFX Userscripts
// @version     3.4.3
// @author      Vash Fiery
// @description Load and setup Eruda with DOM plugin.
// @icon        data:image/png;base64,AAABAAEAEBAAAAEAIABoBAAAFgAAACgAAAAQAAAAIAAAAAEAIAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAvMS8ANDc1ER8hH24dHx2+GhwbuxocGrwZGxq8GRsauxocGrsaHBq9GhwavhocG7scHhyyHiAeaSAiIREiJCIATlBPGSMlJJQeIB/WHyEffxweHVocHhx/HB8d8hocG/8aHBv/Ghwb3B0fHo4dHx1dGhwbZRsdHMwcHh2dIyYkESMlJHYbHhzIIyYkKwAAAAAfIR8AAAAAACgrKWMcHhzyGx0c3x0fHjQcHh0AHB4dABsdHAAfIR8xHB4c1R4gHmodHx6/Ky0riQAAAABHSkgAOz48ACstKwAwMS8BHB4dqCAiILVeYV8FS05MAAAAAAAlJyMAGRsZABweHHAcHhywGx0cvCosKmwICQgALC8tAAAAAAAiJCMADxEQAB4gHoQeIB+QERMTADM2NAAAAAAAAAAAABkbGgAaHBpOGhwasxocGr4gIiGQAAAAACkrKQAiJCMAHiAfAC8xMgEbHRyoHR8evTM1MwojJSMALzEwADo9OwAWGBYAHR8ejhocGr8ZGxq8HB4d8SgqKWMwMi0BHR8eAB0fHwEeIB5jHB4d8BweHfcsLi1uNTc2CCIkIwBFSEUHHR8eOxocG9saHBq9GhwbuxsdHP8dHx7wHiAfpB8hH4EdHx6kHR8e8B4gH/8eIB//HiAe7h8hH7keIB+EICIhpx0fHu0bHRz/GhwauxocG7sdHx7/HyEf/x8hH/8eIB//HyEg/yAiIf8gIiH/ISMh/yAiIP8fISD/HyEf/x4gH/8fIR//HR8e/xocG7sbHRy7HiAe/yAiIf8hIyH/ISMh/yEjIf8hIyH/ICIh/yAiIf8hIyH/ISMh/yEjIf8hIyH/ICIh/x4gH/8aHBu7Gx0cux4gH/8hIyH/ISMi/yEjIf8hIyH/ISMh/yEjIf8gIiH/ISMh/yAiIf8hIyH/ISMh/yEjIf8eIB//GhwbuxsdHLseIB//ICIh/yEjIf8hIyH/ISMh/yEjIf8hIyH/ICIh/yEjIf8gIiH/ISMh/yEjIf8hIyH/HiAf/xsdG7weIB+7HiAe/yAiIf8hIyH/ISMi/yEjIf8hIyH/ISMh/yEjIf8hIyH/ISMh/yAiIf8hIyH/ICIh/x0fHv8dIB6oISQifB0fHv0fIR//ICIh/yEjIf8hIyH/ISMh/yAiIf8hIyH/ICIh/yAiIf8hIyH/ICIh/x8hH/8dHx33ICMhYiQnJRAdHx6aHR8e/B0fHv8eIB//HiAf/x4gH/8eIB//HiAf/x4gH/8eIB//HiAf/x0fHv8eIB75JCYlrDEzMhMkJyUAJCclER4hH2cdHx6xGx0cuxsdHLsbHRy7Gx0cuxsdHLsbHRy7Gx0cuxsdHLwdHx2nJScmaVFUUhtLTUwAAAAAAAAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==
// @require     https://cdn.jsdelivr.net/npm/eruda/eruda.js
// @require     https://cdn.jsdelivr.net/npm/eruda-code/eruda-code.js
// @connect     *
// @match       *://*/*
// @include     *
// @exclude     https://eruda.liriliri.io/*
// @grant       unsafeWindow
// @sandbox     DOM
// @unwrap
// @noframes
// @run-at      document-start
// ==/UserScript==

/* eslint-disable */

(function () {
	'use strict';

	// const getType = _ => Object.prototype.toString.call(_).slice(8, -1);
	const getType = _ => Object.prototype.toString.call(_).slice(8, -1).replace("[object ", "").replace("]", "");

	const con = {
		title: '[%cEruda%c]',
		color: 'color: rgb(29, 155, 240);',
		dbg(...msg) {
			const dt = new Date();
			console.debug(
				`${con.title} %cDBG`, con.color, '', 'color: rgb(255, 212, 0);', `[${dt.getHours()}:${('0' + dt.getMinutes()).slice(-2)}:${('0' + dt.getSeconds()).slice(-2)}]`, ...msg
			);
		},
		err(...msg) {
			console.error(`${con.title} %cERR`, con.color, '', 'color: rgb(249, 24, 128);', ...msg);
			const a = typeof alert !== 'undefined' && alert;
			const t = con.title.replace(/%c/g, '');
			for (const ex of msg) {
				if (typeof ex === 'object' && 'cause' in ex && a) {
					a(`${t} (${ex.cause}) ${ex.message}`);
				}
			}
		},
		info(...msg) {
			console.info(`${con.title} %cINF`, con.color, '', 'color: rgb(0, 186, 124);', ...msg);
		},
		log(...msg) {
			console.log(`${con.title} %cLOG`, con.color, '', 'color: rgb(219, 160, 73);', ...msg);
		}
	};
	const { debug, err, info, log } = con;

	const loadError = (name, type) => {
		err(name + ' is not an ' + type);
		return false;
	};

	const isErudaLoaded = getType(window.eruda) !== 'Object' ? loadError('window.eruda', 'Object') : getType(eruda._isInit) !== 'Boolean' ? loadError('eruda._isInit', 'Boolean') : true;

	//let el = document.createElement('div');
	//document.body.appendChild(el);
	let el = document.createElement('div');
	document.body?.appendChild(el);
	
	var script = document.createElement('script');
	script.id = "Eruda";
	script.referrerPolicy = "origin";
	script.type = "text/javascript";
	script.crossOrigin = "use-credentials";
	script.src = "https://cdn.jsdelivr.net/npm/eruda"; 
	document.body?.append(script);

	if (isErudaLoaded && eruda._isInit === false) {

		eruda.init({
			container: el,
			useShadowDom: false,
			inline: false,
			autoScale: true,
			defaults: {
				transparency: 1,
				displaySize: 70,
				theme: 'Atom One Dark'
			}
		});
		
		if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", eruda.init());
    }
		
    // Initialize on window load (another fallback)
    window.addEventListener("load", eruda.init());

		let console = eruda.get('console');
		console.config.set({
			'displayExtraInfo': true,
			'jsExecution': true,
			'maxLogNum': '100'
		});

		let elements = eruda.get('elements');
		elements.config.set({
			'overrideEventTarget': true
		});

		let sources = eruda.get('sources');
		sources.config.set({
			'formatCode': true,
			'indentSize': 2,
			'showLineNum': true
		});

		let resource = eruda.get('resources');
		resource.config.set({
			'hideErudaSetting': true,
			'observeElement': true
		});

		let entryBtn = eruda.get('entryBtn');
		entryBtn.config.set({
			'rememberPos': false
		});

		eruda.add(erudaCode);

		// const scriptInfo = GM.info;
		// const scriptName = GM.info.script.name;
		// info(`${scriptName}`);

		(() => {
			var style = document.createElement('style');
			style.type = 'text/css';
			style.textContent = `
			.eruda-container {
			  align-items: stretch;
				box-sizing: border-box;
				display: flex;
				z-index: 9999999999 !important;
			}

      .eruda-container .eruda-entry-btn {
        background-color: rgba(249, 24, 128, 0.9) !important;
				z-index: 1000000 !important;
      }`;
      
	    //eruda._shadowRoot.appendChild(style);
      document.body?.append(style);
	  })();
	}
})();
