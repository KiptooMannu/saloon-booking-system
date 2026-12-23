import{$ as O_,Bt as jT,Dt as dv,E as A_,N as Cb,R as FT,Rt as jC,St as b_,Tt as cA,Wt as ka,bt as af,dn as xM,it as QE,kt as ff,mt as _D,nt as PT,pn as xv,rn as u_,sn as vf,un as wT,ut as Xa,w as o,xt as bT}from"./main-CFA7DFPA.js";var H=[`*`];var T=e=>({"mb-4":e});function S(e,n){if(e&1&&(Xa(0,`div`,2),A_(1,`safeHtml`)),e&2){let t=PT();dv(`ngClass`,t.variantClasses.icon)(`innerHTML`,O_(1,2,t.iconSvg),jC)}}function z(e,n){if(e&1&&(ka(0,`h4`,3),u_(1),ff()),e&2){let t=PT();Cb(),vf(` `,t.title,` `)}}function j(e,n){if(e&1&&(ka(0,`p`,5),u_(1),ff()),e&2){let t=PT();dv(`ngClass`,b_(2,T,t.showLink)),Cb(),xv(t.message)}}function B(e,n){if(e&1&&(ka(0,`a`,6),u_(1),ff()),e&2){let t=PT();dv(`routerLink`,t.linkHref),Cb(),vf(` `,t.linkText,` `)}}var L=class e{variant=`default`;title=``;message=``;showLink=!1;linkHref=`#`;linkText=`Learn more`;get variantClasses(){let n={default:{container:`bg-white border-gray-200 text-gray-700 dark:border-gray-800 dark:bg-[#1E2634] dark:text-gray-300`,icon:`text-gray-500 dark:text-gray-400`},success:{container:`bg-green-50 border-green-500 dark:bg-green-500/10 dark:border-green-500/30`,icon:`text-green-500 dark:text-green-400`},error:{container:`bg-red-50 border-red-500 dark:bg-red-500/10 dark:border-red-500/30`,icon:`text-red-500 dark:text-red-400`},destructive:{container:`bg-red-50 border-red-500 dark:bg-red-500/10 dark:border-red-500/30`,icon:`text-red-500 dark:text-red-400`},warning:{container:`bg-amber-50 border-amber-500 dark:bg-amber-500/10 dark:border-amber-500/30`,icon:`text-amber-500 dark:text-amber-400`},info:{container:`bg-sky-50 border-sky-500 dark:bg-sky-500/10 dark:border-sky-500/30`,icon:`text-sky-500 dark:text-sky-400`}};return n[this.variant]||n.default}get iconSvg(){let n={default:`<svg
        class="size-5"
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4M12 8h.01" />
      </svg>`,success:`<svg
        class="size-5"
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M16 9l-5.5 5.5L8 12" />
      </svg>`,error:`<svg
        class="size-5"
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M12 16h.01M12 8v4M15.312 2a2 2 0 011.414.586l4.688 4.688A2 2 0 0122 8.688v6.624a2 2 0 01-.586 1.414l-4.688 4.688a2 2 0 01-1.414.586H8.688a2 2 0 01-1.414-.586l-4.688-4.688A2 2 0 012 15.312V8.688a2 2 0 01.586-1.414l4.688-4.688A2 2 0 018.688 2z" />
      </svg>`,destructive:`<svg
        class="size-5"
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M12 16h.01M12 8v4M15.312 2a2 2 0 011.414.586l4.688 4.688A2 2 0 0122 8.688v6.624a2 2 0 01-.586 1.414l-4.688 4.688a2 2 0 01-1.414.586H8.688a2 2 0 01-1.414-.586l-4.688-4.688A2 2 0 012 15.312V8.688a2 2 0 01.586-1.414l4.688-4.688A2 2 0 018.688 2z" />
      </svg>`,warning:`<svg
        class="size-5"
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M21.73 18l-8-14a2 2 0 00-3.48 0l-8 14A2 2 0 004 21h16a2 2 0 001.73-3M12 9v4M12 17h.01" />
      </svg>`,info:`<svg
        class="size-5"
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4M12 8h.01" />
      </svg>`};return n[this.variant]||n.default}static ɵfac=function(t){return new(t||e)};static ɵcmp=af({type:e,selectors:[[`app-alert`]],inputs:{variant:`variant`,title:`title`,message:`message`,showLink:`showLink`,linkHref:`linkHref`,linkText:`linkText`},ngContentSelectors:H,decls:8,vars:5,consts:[[1,`w-full`,`rounded-xl`,`border`,`p-4`,`text-start`,3,`ngClass`],[1,`grid`,`grid-cols-[auto_1fr]`,`items-start`,`gap-x-2.5`,`gap-y-0.5`],[1,`row-span-2`,`translate-y-0.5`,`shrink-0`,3,`ngClass`,`innerHTML`],[1,`text-base`,`font-medium`,`text-gray-800`,`dark:text-white/90`],[1,`col-start-2`],[1,`text-sm`,`text-gray-500`,`dark:text-gray-400`,3,`ngClass`],[1,`inline-block`,`mt-3`,`text-sm`,`font-medium`,`text-gray-500`,`underline`,`dark:text-gray-400`,3,`routerLink`]],template:function(t,o){t&1&&(FT(),ka(0,`div`,0)(1,`div`,1),wT(2,S,2,4,`div`,2),wT(3,z,2,1,`h4`,3),ka(4,`div`,4),wT(5,j,2,4,`p`,5),wT(6,B,2,2,`a`,6),jT(7),ff()()()),t&2&&(dv(`ngClass`,o.variantClasses.container),Cb(2),bT(o.iconSvg?2:-1),Cb(),bT(o.title?3:-1),Cb(2),bT(o.message?5:-1),Cb(),bT(o.showLink?6:-1))},dependencies:[_D,xM,cA,QE,o],styles:[`[_nghost-%COMP%]{display:block}`]})};export{L as t};