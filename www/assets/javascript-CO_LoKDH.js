import{r as He,a as k,c as We}from"./touch-keys-B4zOchFb.js";var w={exports:{}},M={exports:{}},P;function Ye(){return P||(P=1,function(p,G){(function(O,l){p.exports=l(He())})(k,function(O){var l=O.__namespace__,y=function(e,t){return[t.quote_(e.getFieldValue("COLOUR")),n.ATOMIC]},X=function(e,t){return[t.provideFunction_("colourRandom",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}() {
  var num = Math.floor(Math.random() * Math.pow(2, 24));
  return '#' + ('00000' + num.toString(16)).substr(-6);
}
`)+"()",n.FUNCTION_CALL]},H=function(e,t){const r=t.valueToCode(e,"RED",n.NONE)||0,o=t.valueToCode(e,"GREEN",n.NONE)||0;return e=t.valueToCode(e,"BLUE",n.NONE)||0,[t.provideFunction_("colourRgb",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(r, g, b) {
  r = Math.max(Math.min(Number(r), 100), 0) * 2.55;
  g = Math.max(Math.min(Number(g), 100), 0) * 2.55;
  b = Math.max(Math.min(Number(b), 100), 0) * 2.55;
  r = ('0' + (Math.round(r) || 0).toString(16)).slice(-2);
  g = ('0' + (Math.round(g) || 0).toString(16)).slice(-2);
  b = ('0' + (Math.round(b) || 0).toString(16)).slice(-2);
  return '#' + r + g + b;
}
`)+"("+r+", "+o+", "+e+")",n.FUNCTION_CALL]},W=function(e,t){const r=t.valueToCode(e,"COLOUR1",n.NONE)||"'#000000'",o=t.valueToCode(e,"COLOUR2",n.NONE)||"'#000000'";return e=t.valueToCode(e,"RATIO",n.NONE)||.5,[t.provideFunction_("colourBlend",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(c1, c2, ratio) {
  ratio = Math.max(Math.min(Number(ratio), 1), 0);
  var r1 = parseInt(c1.substring(1, 3), 16);
  var g1 = parseInt(c1.substring(3, 5), 16);
  var b1 = parseInt(c1.substring(5, 7), 16);
  var r2 = parseInt(c2.substring(1, 3), 16);
  var g2 = parseInt(c2.substring(3, 5), 16);
  var b2 = parseInt(c2.substring(5, 7), 16);
  var r = Math.round(r1 * (1 - ratio) + r2 * ratio);
  var g = Math.round(g1 * (1 - ratio) + g2 * ratio);
  var b = Math.round(b1 * (1 - ratio) + b2 * ratio);
  r = ('0' + (r || 0).toString(16)).slice(-2);
  g = ('0' + (g || 0).toString(16)).slice(-2);
  b = ('0' + (b || 0).toString(16)).slice(-2);
  return '#' + r + g + b;
}
`)+"("+r+", "+o+", "+e+")",n.FUNCTION_CALL]},Y=function(e,t){return["[]",n.ATOMIC]},q=function(e,t){const r=Array(e.itemCount_);for(let o=0;o<e.itemCount_;o++)r[o]=t.valueToCode(e,"ADD"+o,n.NONE)||"null";return["["+r.join(", ")+"]",n.ATOMIC]},Q=function(e,t){const r=t.provideFunction_("listsRepeat",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(value, n) {
  var array = [];
  for (var i = 0; i < n; i++) {
    array[i] = value;
  }
  return array;
}
`),o=t.valueToCode(e,"ITEM",n.NONE)||"null";return e=t.valueToCode(e,"NUM",n.NONE)||"0",[r+"("+o+", "+e+")",n.FUNCTION_CALL]},J=function(e,t){return[(t.valueToCode(e,"VALUE",n.MEMBER)||"[]")+".length",n.MEMBER]},z=function(e,t){return["!"+(t.valueToCode(e,"VALUE",n.MEMBER)||"[]")+".length",n.LOGICAL_NOT]},K=function(e,t){const r=e.getFieldValue("END")==="FIRST"?"indexOf":"lastIndexOf",o=t.valueToCode(e,"FIND",n.NONE)||"''";return t=(t.valueToCode(e,"VALUE",n.MEMBER)||"[]")+"."+r+"("+o+")",e.workspace.options.oneBasedIndex?[t+" + 1",n.ADDITION]:[t,n.FUNCTION_CALL]},Z=function(e,t){const r=e.getFieldValue("MODE")||"GET",o=e.getFieldValue("WHERE")||"FROM_START";var s=t.valueToCode(e,"VALUE",o==="RANDOM"?n.NONE:n.MEMBER)||"[]";switch(o){case"FIRST":if(r==="GET")return[s+"[0]",n.MEMBER];if(r==="GET_REMOVE")return[s+".shift()",n.MEMBER];if(r==="REMOVE")return s+`.shift();
`;break;case"LAST":if(r==="GET")return[s+".slice(-1)[0]",n.MEMBER];if(r==="GET_REMOVE")return[s+".pop()",n.MEMBER];if(r==="REMOVE")return s+`.pop();
`;break;case"FROM_START":if(e=t.getAdjusted(e,"AT"),r==="GET")return[s+"["+e+"]",n.MEMBER];if(r==="GET_REMOVE")return[s+".splice("+e+", 1)[0]",n.FUNCTION_CALL];if(r==="REMOVE")return s+".splice("+e+`, 1);
`;break;case"FROM_END":if(e=t.getAdjusted(e,"AT",1,!0),r==="GET")return[s+".slice("+e+")[0]",n.FUNCTION_CALL];if(r==="GET_REMOVE")return[s+".splice("+e+", 1)[0]",n.FUNCTION_CALL];if(r==="REMOVE")return s+".splice("+e+", 1);";break;case"RANDOM":if(s=t.provideFunction_("listsGetRandomItem",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(list, remove) {
  var x = Math.floor(Math.random() * list.length);
  if (remove) {
    return list.splice(x, 1)[0];
  } else {
    return list[x];
  }
}
`)+"("+s+", "+(r!=="GET")+")",r==="GET"||r==="GET_REMOVE")return[s,n.FUNCTION_CALL];if(r==="REMOVE")return s+`;
`}throw Error("Unhandled combination (lists_getIndex).")},ee=function(e,t){function r(){if(o.match(/^\w+$/))return"";const d=t.nameDB_.getDistinctName("tmpList",l.NameType$$module$build$src$core$names.VARIABLE),m="var "+d+" = "+o+`;
`;return o=d,m}let o=t.valueToCode(e,"LIST",n.MEMBER)||"[]";const s=e.getFieldValue("MODE")||"GET";var i=e.getFieldValue("WHERE")||"FROM_START";const u=t.valueToCode(e,"TO",n.ASSIGNMENT)||"null";switch(i){case"FIRST":if(s==="SET")return o+"[0] = "+u+`;
`;if(s==="INSERT")return o+".unshift("+u+`);
`;break;case"LAST":if(s==="SET")return r()+(o+"["+o+".length - 1] = "+u+`;
`);if(s==="INSERT")return o+".push("+u+`);
`;break;case"FROM_START":if(e=t.getAdjusted(e,"AT"),s==="SET")return o+"["+e+"] = "+u+`;
`;if(s==="INSERT")return o+".splice("+e+", 0, "+u+`);
`;break;case"FROM_END":if(e=t.getAdjusted(e,"AT",1,!1,n.SUBTRACTION),i=r(),s==="SET")return i+(o+"["+o+".length - "+e+"] = "+u+`;
`);if(s==="INSERT")return i+(o+".splice("+o+".length - "+e+", 0, "+u+`);
`);break;case"RANDOM":if(e=r(),i=t.nameDB_.getDistinctName("tmpX",l.NameType$$module$build$src$core$names.VARIABLE),e+="var "+i+" = Math.floor(Math.random() * "+o+`.length);
`,s==="SET")return e+(o+"["+i+"] = "+u+`;
`);if(s==="INSERT")return e+(o+".splice("+i+", 0, "+u+`);
`)}throw Error("Unhandled combination (lists_setIndex).")},te=function(e,t){var r={FIRST:"First",LAST:"Last",FROM_START:"FromStart",FROM_END:"FromEnd"},o=t.valueToCode(e,"LIST",n.MEMBER)||"[]";const s=e.getFieldValue("WHERE1"),i=e.getFieldValue("WHERE2");if(s==="FIRST"&&i==="LAST")o+=".slice(0)";else if(o.match(/^\w+$/)||s!=="FROM_END"&&i==="FROM_START"){switch(s){case"FROM_START":r=t.getAdjusted(e,"AT1");break;case"FROM_END":r=t.getAdjusted(e,"AT1",1,!1,n.SUBTRACTION),r=o+".length - "+r;break;case"FIRST":r="0";break;default:throw Error("Unhandled option (lists_getSublist).")}switch(i){case"FROM_START":t=t.getAdjusted(e,"AT2",1);break;case"FROM_END":t=t.getAdjusted(e,"AT2",0,!1,n.SUBTRACTION),t=o+".length - "+t;break;case"LAST":t=o+".length";break;default:throw Error("Unhandled option (lists_getSublist).")}o=o+".slice("+r+", "+t+")"}else{const u=t.getAdjusted(e,"AT1");e=t.getAdjusted(e,"AT2"),o=t.provideFunction_("subsequence"+r[s]+r[i],`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(sequence${s==="FROM_END"||s==="FROM_START"?", at1":""}${i==="FROM_END"||i==="FROM_START"?", at2":""}) {
  var start = ${x("sequence",s,"at1")};
  var end = ${x("sequence",i,"at2")} + 1;
  return sequence.slice(start, end);
}
`)+"("+o+(s==="FROM_END"||s==="FROM_START"?", "+u:"")+(i==="FROM_END"||i==="FROM_START"?", "+e:"")+")"}return[o,n.FUNCTION_CALL]},re=function(e,t){const r=t.valueToCode(e,"LIST",n.FUNCTION_CALL)||"[]",o=e.getFieldValue("DIRECTION")==="1"?1:-1;return e=e.getFieldValue("TYPE"),t=t.provideFunction_("listsGetSortCompare",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(type, direction) {
  var compareFuncs = {
    'NUMERIC': function(a, b) {
        return Number(a) - Number(b); },
    'TEXT': function(a, b) {
        return String(a) > String(b) ? 1 : -1; },
    'IGNORE_CASE': function(a, b) {
        return String(a).toLowerCase() > String(b).toLowerCase() ? 1 : -1; },
  };
  var compare = compareFuncs[type];
  return function(a, b) { return compare(a, b) * direction; };
}
      `),[r+".slice().sort("+t+'("'+e+'", '+o+"))",n.FUNCTION_CALL]},ne=function(e,t){let r=t.valueToCode(e,"INPUT",n.MEMBER);if(t=t.valueToCode(e,"DELIM",n.NONE)||"''",e=e.getFieldValue("MODE"),e==="SPLIT")r||(r="''"),e="split";else if(e==="JOIN")r||(r="[]"),e="join";else throw Error("Unknown mode: "+e);return[r+"."+e+"("+t+")",n.FUNCTION_CALL]},oe=function(e,t){return[(t.valueToCode(e,"LIST",n.FUNCTION_CALL)||"[]")+".slice().reverse()",n.FUNCTION_CALL]},f=function(e,t){var r=0;let o="";t.STATEMENT_PREFIX&&(o+=t.injectId(t.STATEMENT_PREFIX,e));do{const s=t.valueToCode(e,"IF"+r,n.NONE)||"false";let i=t.statementToCode(e,"DO"+r);t.STATEMENT_SUFFIX&&(i=t.prefixLines(t.injectId(t.STATEMENT_SUFFIX,e),t.INDENT)+i),o+=(0<r?" else ":"")+"if ("+s+`) {
`+i+"}",r++}while(e.getInput("IF"+r));return(e.getInput("ELSE")||t.STATEMENT_SUFFIX)&&(r=t.statementToCode(e,"ELSE"),t.STATEMENT_SUFFIX&&(r=t.prefixLines(t.injectId(t.STATEMENT_SUFFIX,e),t.INDENT)+r),o+=` else {
`+r+"}"),o+`
`},se=function(e,t){const r={EQ:"==",NEQ:"!=",LT:"<",LTE:"<=",GT:">",GTE:">="}[e.getFieldValue("OP")],o=r==="=="||r==="!="?n.EQUALITY:n.RELATIONAL,s=t.valueToCode(e,"A",o)||"0";return e=t.valueToCode(e,"B",o)||"0",[s+" "+r+" "+e,o]},ie=function(e,t){const r=e.getFieldValue("OP")==="AND"?"&&":"||",o=r==="&&"?n.LOGICAL_AND:n.LOGICAL_OR;let s=t.valueToCode(e,"A",o);return e=t.valueToCode(e,"B",o),s||e?(t=r==="&&"?"true":"false",s||(s=t),e||(e=t)):e=s="false",[s+" "+r+" "+e,o]},ue=function(e,t){const r=n.LOGICAL_NOT;return["!"+(t.valueToCode(e,"BOOL",r)||"true"),r]},le=function(e,t){return[e.getFieldValue("BOOL")==="TRUE"?"true":"false",n.ATOMIC]},ae=function(e,t){return["null",n.ATOMIC]},ce=function(e,t){const r=t.valueToCode(e,"IF",n.CONDITIONAL)||"false",o=t.valueToCode(e,"THEN",n.CONDITIONAL)||"null";return e=t.valueToCode(e,"ELSE",n.CONDITIONAL)||"null",[r+" ? "+o+" : "+e,n.CONDITIONAL]},R=function(e,t){let r;r=e.getField("TIMES")?String(Number(e.getFieldValue("TIMES"))):t.valueToCode(e,"TIMES",n.ASSIGNMENT)||"0";let o=t.statementToCode(e,"DO");o=t.addLoopTrap(o,e),e="";const s=t.nameDB_.getDistinctName("count",l.NameType$$module$build$src$core$names.VARIABLE);let i=r;return r.match(/^\w+$/)||l.isNumber$$module$build$src$core$utils$string(r)||(i=t.nameDB_.getDistinctName("repeat_end",l.NameType$$module$build$src$core$names.VARIABLE),e+="var "+i+" = "+r+`;
`),e+("for (var "+s+" = 0; "+s+" < "+i+"; "+s+`++) {
`+o+`}
`)},$e=function(e,t){const r=e.getFieldValue("MODE")==="UNTIL";let o=t.valueToCode(e,"BOOL",r?n.LOGICAL_NOT:n.NONE)||"false",s=t.statementToCode(e,"DO");return s=t.addLoopTrap(s,e),r&&(o="!"+o),"while ("+o+`) {
`+s+`}
`},de=function(e,t){var r=t.getVariableName(e.getFieldValue("VAR")),o=t.valueToCode(e,"FROM",n.ASSIGNMENT)||"0",s=t.valueToCode(e,"TO",n.ASSIGNMENT)||"0";const i=t.valueToCode(e,"BY",n.ASSIGNMENT)||"1";let u=t.statementToCode(e,"DO");if(u=t.addLoopTrap(u,e),l.isNumber$$module$build$src$core$utils$string(o)&&l.isNumber$$module$build$src$core$utils$string(s)&&l.isNumber$$module$build$src$core$utils$string(i))t=Number(o)<=Number(s),e="for ("+r+" = "+o+"; "+r+(t?" <= ":" >= ")+s+"; "+r,r=Math.abs(Number(i)),e=r===1?e+(t?"++":"--"):e+((t?" += ":" -= ")+r),e+=`) {
`+u+`}
`;else{e="";let d=o;o.match(/^\w+$/)||l.isNumber$$module$build$src$core$utils$string(o)||(d=t.nameDB_.getDistinctName(r+"_start",l.NameType$$module$build$src$core$names.VARIABLE),e+="var "+d+" = "+o+`;
`),o=s,s.match(/^\w+$/)||l.isNumber$$module$build$src$core$utils$string(s)||(o=t.nameDB_.getDistinctName(r+"_end",l.NameType$$module$build$src$core$names.VARIABLE),e+="var "+o+" = "+s+`;
`),s=t.nameDB_.getDistinctName(r+"_inc",l.NameType$$module$build$src$core$names.VARIABLE),e+="var "+s+" = ",e=l.isNumber$$module$build$src$core$utils$string(i)?e+(Math.abs(Number(i))+`;
`):e+("Math.abs("+i+`);
`),e+="if ("+d+" > "+o+`) {
`,e+=t.INDENT+s+" = -"+s+`;
`,e=e+`}
for (`+(r+" = "+d+"; "+s+" >= 0 ? "+r+" <= "+o+" : "+r+" >= "+o+"; "+r+" += "+s+`) {
`+u+`}
`)}return e},Te=function(e,t){const r=t.getVariableName(e.getFieldValue("VAR"));var o=t.valueToCode(e,"LIST",n.ASSIGNMENT)||"[]";let s=t.statementToCode(e,"DO");s=t.addLoopTrap(s,e),e="";let i=o;return o.match(/^\w+$/)||(i=t.nameDB_.getDistinctName(r+"_list",l.NameType$$module$build$src$core$names.VARIABLE),e+="var "+i+" = "+o+`;
`),o=t.nameDB_.getDistinctName(r+"_index",l.NameType$$module$build$src$core$names.VARIABLE),s=t.INDENT+r+" = "+i+"["+o+`];
`+s,e+("for (var "+o+" in "+i+`) {
`+s+`}
`)},Ne=function(e,t){let r="";if(t.STATEMENT_PREFIX&&(r+=t.injectId(t.STATEMENT_PREFIX,e)),t.STATEMENT_SUFFIX&&(r+=t.injectId(t.STATEMENT_SUFFIX,e)),t.STATEMENT_PREFIX){const o=e.getSurroundLoop();o&&!o.suppressPrefixSuffix&&(r+=t.injectId(t.STATEMENT_PREFIX,o))}switch(e.getFieldValue("FLOW")){case"BREAK":return r+`break;
`;case"CONTINUE":return r+`continue;
`}throw Error("Unknown flow statement.")},Ee=function(e,t){return e=Number(e.getFieldValue("NUM")),[String(e),0<=e?n.ATOMIC:n.UNARY_NEGATION]},_e=function(e,t){var r={ADD:[" + ",n.ADDITION],MINUS:[" - ",n.SUBTRACTION],MULTIPLY:[" * ",n.MULTIPLICATION],DIVIDE:[" / ",n.DIVISION],POWER:[null,n.NONE]}[e.getFieldValue("OP")];const o=r[0];r=r[1];const s=t.valueToCode(e,"A",r)||"0";return e=t.valueToCode(e,"B",r)||"0",o?[s+o+e,r]:["Math.pow("+s+", "+e+")",n.FUNCTION_CALL]},C=function(e,t){const r=e.getFieldValue("OP");let o;if(r==="NEG")return e=t.valueToCode(e,"NUM",n.UNARY_NEGATION)||"0",e[0]==="-"&&(e=" "+e),["-"+e,n.UNARY_NEGATION];switch(e=r==="SIN"||r==="COS"||r==="TAN"?t.valueToCode(e,"NUM",n.DIVISION)||"0":t.valueToCode(e,"NUM",n.NONE)||"0",r){case"ABS":o="Math.abs("+e+")";break;case"ROOT":o="Math.sqrt("+e+")";break;case"LN":o="Math.log("+e+")";break;case"EXP":o="Math.exp("+e+")";break;case"POW10":o="Math.pow(10,"+e+")";break;case"ROUND":o="Math.round("+e+")";break;case"ROUNDUP":o="Math.ceil("+e+")";break;case"ROUNDDOWN":o="Math.floor("+e+")";break;case"SIN":o="Math.sin("+e+" / 180 * Math.PI)";break;case"COS":o="Math.cos("+e+" / 180 * Math.PI)";break;case"TAN":o="Math.tan("+e+" / 180 * Math.PI)"}if(o)return[o,n.FUNCTION_CALL];switch(r){case"LOG10":o="Math.log("+e+") / Math.log(10)";break;case"ASIN":o="Math.asin("+e+") / Math.PI * 180";break;case"ACOS":o="Math.acos("+e+") / Math.PI * 180";break;case"ATAN":o="Math.atan("+e+") / Math.PI * 180";break;default:throw Error("Unknown math operator: "+r)}return[o,n.DIVISION]},Ie=function(e,t){return{PI:["Math.PI",n.MEMBER],E:["Math.E",n.MEMBER],GOLDEN_RATIO:["(1 + Math.sqrt(5)) / 2",n.DIVISION],SQRT2:["Math.SQRT2",n.MEMBER],SQRT1_2:["Math.SQRT1_2",n.MEMBER],INFINITY:["Infinity",n.ATOMIC]}[e.getFieldValue("CONSTANT")]},Oe=function(e,t){var r={EVEN:[" % 2 === 0",n.MODULUS,n.EQUALITY],ODD:[" % 2 === 1",n.MODULUS,n.EQUALITY],WHOLE:[" % 1 === 0",n.MODULUS,n.EQUALITY],POSITIVE:[" > 0",n.RELATIONAL,n.RELATIONAL],NEGATIVE:[" < 0",n.RELATIONAL,n.RELATIONAL],DIVISIBLE_BY:[null,n.MODULUS,n.EQUALITY],PRIME:[null,n.NONE,n.FUNCTION_CALL]};const o=e.getFieldValue("PROPERTY"),[s,i,u]=r[o];return r=t.valueToCode(e,"NUMBER_TO_CHECK",i)||"0",o==="PRIME"?e=t.provideFunction_("mathIsPrime",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(n) {
  // https://en.wikipedia.org/wiki/Primality_test#Naive_methods
  if (n == 2 || n == 3) {
    return true;
  }
  // False if n is NaN, negative, is 1, or not whole.
  // And false if n is divisible by 2 or 3.
  if (isNaN(n) || n <= 1 || n % 1 !== 0 || n % 2 === 0 || n % 3 === 0) {
    return false;
  }
  // Check all the numbers of form 6k +/- 1, up to sqrt(n).
  for (var x = 6; x <= Math.sqrt(n) + 1; x += 6) {
    if (n % (x - 1) === 0 || n % (x + 1) === 0) {
      return false;
    }
  }
  return true;
}
`)+"("+r+")":o==="DIVISIBLE_BY"?(e=t.valueToCode(e,"DIVISOR",n.MODULUS)||"0",e=r+" % "+e+" === 0"):e=r+s,[e,u]},Ae=function(e,t){const r=t.valueToCode(e,"DELTA",n.ADDITION)||"0";return e=t.getVariableName(e.getFieldValue("VAR")),e+" = (typeof "+e+" === 'number' ? "+e+" : 0) + "+r+`;
`},me=function(e,t){var r=e.getFieldValue("OP");switch(r){case"SUM":e=t.valueToCode(e,"LIST",n.MEMBER)||"[]",e+=".reduce(function(x, y) {return x + y;}, 0)";break;case"MIN":e=t.valueToCode(e,"LIST",n.NONE)||"[]",e="Math.min.apply(null, "+e+")";break;case"MAX":e=t.valueToCode(e,"LIST",n.NONE)||"[]",e="Math.max.apply(null, "+e+")";break;case"AVERAGE":r=t.provideFunction_("mathMean",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(myList) {
  return myList.reduce(function(x, y) {return x + y;}, 0) / myList.length;
}
`),e=t.valueToCode(e,"LIST",n.NONE)||"[]",e=r+"("+e+")";break;case"MEDIAN":r=t.provideFunction_("mathMedian",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(myList) {
  var localList = myList.filter(function (x) {return typeof x === 'number';});
  if (!localList.length) return null;
  localList.sort(function(a, b) {return b - a;});
  if (localList.length % 2 === 0) {
    return (localList[localList.length / 2 - 1] + localList[localList.length / 2]) / 2;
  } else {
    return localList[(localList.length - 1) / 2];
  }
}
`),e=t.valueToCode(e,"LIST",n.NONE)||"[]",e=r+"("+e+")";break;case"MODE":r=t.provideFunction_("mathModes",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(values) {
  var modes = [];
  var counts = [];
  var maxCount = 0;
  for (var i = 0; i < values.length; i++) {
    var value = values[i];
    var found = false;
    var thisCount;
    for (var j = 0; j < counts.length; j++) {
      if (counts[j][0] === value) {
        thisCount = ++counts[j][1];
        found = true;
        break;
      }
    }
    if (!found) {
      counts.push([value, 1]);
      thisCount = 1;
    }
    maxCount = Math.max(thisCount, maxCount);
  }
  for (var j = 0; j < counts.length; j++) {
    if (counts[j][1] === maxCount) {
        modes.push(counts[j][0]);
    }
  }
  return modes;
}
`),e=t.valueToCode(e,"LIST",n.NONE)||"[]",e=r+"("+e+")";break;case"STD_DEV":r=t.provideFunction_("mathStandardDeviation",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(numbers) {
  var n = numbers.length;
  if (!n) return null;
  var mean = numbers.reduce(function(x, y) {return x + y;}) / n;
  var variance = 0;
  for (var j = 0; j < n; j++) {
    variance += Math.pow(numbers[j] - mean, 2);
  }
  variance = variance / n;
  return Math.sqrt(variance);
}
`),e=t.valueToCode(e,"LIST",n.NONE)||"[]",e=r+"("+e+")";break;case"RANDOM":r=t.provideFunction_("mathRandomList",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(list) {
  var x = Math.floor(Math.random() * list.length);
  return list[x];
}
`),e=t.valueToCode(e,"LIST",n.NONE)||"[]",e=r+"("+e+")";break;default:throw Error("Unknown operator: "+r)}return[e,n.FUNCTION_CALL]},ge=function(e,t){const r=t.valueToCode(e,"DIVIDEND",n.MODULUS)||"0";return e=t.valueToCode(e,"DIVISOR",n.MODULUS)||"0",[r+" % "+e,n.MODULUS]},pe=function(e,t){const r=t.valueToCode(e,"VALUE",n.NONE)||"0",o=t.valueToCode(e,"LOW",n.NONE)||"0";return e=t.valueToCode(e,"HIGH",n.NONE)||"Infinity",["Math.min(Math.max("+r+", "+o+"), "+e+")",n.FUNCTION_CALL]},Ce=function(e,t){const r=t.valueToCode(e,"FROM",n.NONE)||"0";return e=t.valueToCode(e,"TO",n.NONE)||"0",[t.provideFunction_("mathRandomInt",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(a, b) {
  if (a > b) {
    // Swap a and b to ensure a is smaller.
    var c = a;
    a = b;
    b = c;
  }
  return Math.floor(Math.random() * (b - a + 1) + a);
}
`)+"("+r+", "+e+")",n.FUNCTION_CALL]},Le=function(e,t){return["Math.random()",n.FUNCTION_CALL]},ve=function(e,t){const r=t.valueToCode(e,"X",n.NONE)||"0";return["Math.atan2("+(t.valueToCode(e,"Y",n.NONE)||"0")+", "+r+") / Math.PI * 180",n.DIVISION]},h=function(e,t){const r=t.getProcedureName(e.getFieldValue("NAME"));var o="";t.STATEMENT_PREFIX&&(o+=t.injectId(t.STATEMENT_PREFIX,e)),t.STATEMENT_SUFFIX&&(o+=t.injectId(t.STATEMENT_SUFFIX,e)),o&&(o=t.prefixLines(o,t.INDENT));let s="";t.INFINITE_LOOP_TRAP&&(s=t.prefixLines(t.injectId(t.INFINITE_LOOP_TRAP,e),t.INDENT));const i=t.statementToCode(e,"STACK");let u=t.valueToCode(e,"RETURN",n.NONE)||"",d="";i&&u&&(d=o),u&&(u=t.INDENT+"return "+u+`;
`);const m=[],b=e.getVars();for(let g=0;g<b.length;g++)m[g]=t.getVariableName(b[g]);return o="function "+r+"("+m.join(", ")+`) {
`+o+s+i+d+u+"}",o=t.scrub_(e,o),t.definitions_["%"+r]=o,null},Me=function(e,t){const r=t.getProcedureName(e.getFieldValue("NAME")),o=[],s=e.getVars();for(let i=0;i<s.length;i++)o[i]=t.valueToCode(e,"ARG"+i,n.NONE)||"null";return[r+"("+o.join(", ")+")",n.FUNCTION_CALL]},fe=function(e,t){return t.forBlock.procedures_callreturn(e,t)[0]+`;
`},Re=function(e,t){let r="if ("+(t.valueToCode(e,"CONDITION",n.NONE)||"false")+`) {
`;return t.STATEMENT_SUFFIX&&(r+=t.prefixLines(t.injectId(t.STATEMENT_SUFFIX,e),t.INDENT)),e.hasReturnValue_?(e=t.valueToCode(e,"VALUE",n.NONE)||"null",r+=t.INDENT+"return "+e+`;
`):r+=t.INDENT+`return;
`,r+`}
`},he=function(e,t){return[t.quote_(e.getFieldValue("TEXT")),n.ATOMIC]},Fe=function(e,t){return e=t.multiline_quote_(e.getFieldValue("TEXT")),t=e.indexOf("+")!==-1?n.ADDITION:n.ATOMIC,[e,t]},Se=function(e,t){switch(e.itemCount_){case 0:return["''",n.ATOMIC];case 1:return e=t.valueToCode(e,"ADD0",n.NONE)||"''",A(e);case 2:var r=t.valueToCode(e,"ADD0",n.NONE)||"''";return e=t.valueToCode(e,"ADD1",n.NONE)||"''",[A(r)[0]+" + "+A(e)[0],n.ADDITION];default:r=Array(e.itemCount_);for(let o=0;o<e.itemCount_;o++)r[o]=t.valueToCode(e,"ADD"+o,n.NONE)||"''";return["["+r.join(",")+"].join('')",n.FUNCTION_CALL]}},De=function(e,t){const r=t.getVariableName(e.getFieldValue("VAR"));return e=t.valueToCode(e,"TEXT",n.NONE)||"''",r+" += "+A(e)[0]+`;
`},Ue=function(e,t){return[(t.valueToCode(e,"VALUE",n.MEMBER)||"''")+".length",n.MEMBER]},xe=function(e,t){return["!"+(t.valueToCode(e,"VALUE",n.MEMBER)||"''")+".length",n.LOGICAL_NOT]},je=function(e,t){const r=e.getFieldValue("END")==="FIRST"?"indexOf":"lastIndexOf",o=t.valueToCode(e,"FIND",n.NONE)||"''";return t=(t.valueToCode(e,"VALUE",n.MEMBER)||"''")+"."+r+"("+o+")",e.workspace.options.oneBasedIndex?[t+" + 1",n.ADDITION]:[t,n.FUNCTION_CALL]},Ve=function(e,t){const r=e.getFieldValue("WHERE")||"FROM_START",o=t.valueToCode(e,"VALUE",r==="RANDOM"?n.NONE:n.MEMBER)||"''";switch(r){case"FIRST":return[o+".charAt(0)",n.FUNCTION_CALL];case"LAST":return[o+".slice(-1)",n.FUNCTION_CALL];case"FROM_START":return e=t.getAdjusted(e,"AT"),[o+".charAt("+e+")",n.FUNCTION_CALL];case"FROM_END":return e=t.getAdjusted(e,"AT",1,!0),[o+".slice("+e+").charAt(0)",n.FUNCTION_CALL];case"RANDOM":return[t.provideFunction_("textRandomLetter",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(text) {
  var x = Math.floor(Math.random() * text.length);
  return text[x];
}
`)+"("+o+")",n.FUNCTION_CALL]}throw Error("Unhandled option (text_charAt).")},Be=function(e,t){var r={FIRST:"First",LAST:"Last",FROM_START:"FromStart",FROM_END:"FromEnd"};const o=e.getFieldValue("WHERE1"),s=e.getFieldValue("WHERE2");var i=o!=="FROM_END"&&o!=="LAST"&&s!=="FROM_END"&&s!=="LAST",u=t.valueToCode(e,"STRING",i?n.MEMBER:n.NONE)||"''";if(o==="FIRST"&&s==="LAST")return[u,n.NONE];if(u.match(/^'?\w+'?$/)||i){switch(o){case"FROM_START":r=t.getAdjusted(e,"AT1");break;case"FROM_END":r=t.getAdjusted(e,"AT1",1,!1,n.SUBTRACTION),r=u+".length - "+r;break;case"FIRST":r="0";break;default:throw Error("Unhandled option (text_getSubstring).")}switch(s){case"FROM_START":t=t.getAdjusted(e,"AT2",1);break;case"FROM_END":t=t.getAdjusted(e,"AT2",0,!1,n.SUBTRACTION),t=u+".length - "+t;break;case"LAST":t=u+".length";break;default:throw Error("Unhandled option (text_getSubstring).")}u=u+".slice("+r+", "+t+")"}else i=t.getAdjusted(e,"AT1"),e=t.getAdjusted(e,"AT2"),u=t.provideFunction_("subsequence"+r[o]+r[s],`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(sequence${o==="FROM_END"||o==="FROM_START"?", at1":""}${s==="FROM_END"||s==="FROM_START"?", at2":""}) {
  var start = ${j("sequence",o,"at1")};
  var end = ${j("sequence",s,"at2")} + 1;
  return sequence.slice(start, end);
}
`)+"("+u+(o==="FROM_END"||o==="FROM_START"?", "+i:"")+(s==="FROM_END"||s==="FROM_START"?", "+e:"")+")";return[u,n.FUNCTION_CALL]},be=function(e,t){const r={UPPERCASE:".toUpperCase()",LOWERCASE:".toLowerCase()",TITLECASE:null}[e.getFieldValue("CASE")];return e=t.valueToCode(e,"TEXT",r?n.MEMBER:n.NONE)||"''",[r?e+r:t.provideFunction_("textToTitleCase",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(str) {
  return str.replace(/\\S+/g,
      function(txt) {return txt[0].toUpperCase() + txt.substring(1).toLowerCase();});
}
`)+"("+e+")",n.FUNCTION_CALL]},Pe=function(e,t){const r={LEFT:".replace(/^[\\s\\xa0]+/, '')",RIGHT:".replace(/[\\s\\xa0]+$/, '')",BOTH:".trim()"}[e.getFieldValue("MODE")];return[(t.valueToCode(e,"TEXT",n.MEMBER)||"''")+r,n.FUNCTION_CALL]},ke=function(e,t){return"window.alert("+(t.valueToCode(e,"TEXT",n.NONE)||"''")+`);
`},F=function(e,t){return t="window.prompt("+(e.getField("TEXT")?t.quote_(e.getFieldValue("TEXT")):t.valueToCode(e,"TEXT",n.NONE)||"''")+")",e.getFieldValue("TYPE")==="NUMBER"&&(t="Number("+t+")"),[t,n.FUNCTION_CALL]},we=function(e,t){const r=t.valueToCode(e,"TEXT",n.NONE)||"''";return e=t.valueToCode(e,"SUB",n.NONE)||"''",[t.provideFunction_("textCount",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(haystack, needle) {
  if (needle.length === 0) {
    return haystack.length + 1;
  } else {
    return haystack.split(needle).length - 1;
  }
}
`)+"("+r+", "+e+")",n.FUNCTION_CALL]},Ge=function(e,t){const r=t.valueToCode(e,"TEXT",n.NONE)||"''",o=t.valueToCode(e,"FROM",n.NONE)||"''";return e=t.valueToCode(e,"TO",n.NONE)||"''",[t.provideFunction_("textReplace",`
function ${t.FUNCTION_NAME_PLACEHOLDER_}(haystack, needle, replacement) {
  needle = needle.replace(/([-()\\[\\]{}+?*.$\\^|,:#<!\\\\])/g, '\\\\$1')
                 .replace(/\\x08/g, '\\\\x08');
  return haystack.replace(new RegExp(needle, 'g'), replacement);
}
`)+"("+r+", "+o+", "+e+")",n.FUNCTION_CALL]},ye=function(e,t){return[(t.valueToCode(e,"TEXT",n.MEMBER)||"''")+".split('').reverse().join('')",n.FUNCTION_CALL]},S=function(e,t){return[t.getVariableName(e.getFieldValue("VAR")),n.ATOMIC]},D=function(e,t){const r=t.valueToCode(e,"VALUE",n.ASSIGNMENT)||"0";return t.getVariableName(e.getFieldValue("VAR"))+" = "+r+`;
`},n;(function(e){e[e.ATOMIC=0]="ATOMIC",e[e.NEW=1.1]="NEW",e[e.MEMBER=1.2]="MEMBER",e[e.FUNCTION_CALL=2]="FUNCTION_CALL",e[e.INCREMENT=3]="INCREMENT",e[e.DECREMENT=3]="DECREMENT",e[e.BITWISE_NOT=4.1]="BITWISE_NOT",e[e.UNARY_PLUS=4.2]="UNARY_PLUS",e[e.UNARY_NEGATION=4.3]="UNARY_NEGATION",e[e.LOGICAL_NOT=4.4]="LOGICAL_NOT",e[e.TYPEOF=4.5]="TYPEOF",e[e.VOID=4.6]="VOID",e[e.DELETE=4.7]="DELETE",e[e.AWAIT=4.8]="AWAIT",e[e.EXPONENTIATION=5]="EXPONENTIATION",e[e.MULTIPLICATION=5.1]="MULTIPLICATION",e[e.DIVISION=5.2]="DIVISION",e[e.MODULUS=5.3]="MODULUS",e[e.SUBTRACTION=6.1]="SUBTRACTION",e[e.ADDITION=6.2]="ADDITION",e[e.BITWISE_SHIFT=7]="BITWISE_SHIFT",e[e.RELATIONAL=8]="RELATIONAL",e[e.IN=8]="IN",e[e.INSTANCEOF=8]="INSTANCEOF",e[e.EQUALITY=9]="EQUALITY",e[e.BITWISE_AND=10]="BITWISE_AND",e[e.BITWISE_XOR=11]="BITWISE_XOR",e[e.BITWISE_OR=12]="BITWISE_OR",e[e.LOGICAL_AND=13]="LOGICAL_AND",e[e.LOGICAL_OR=14]="LOGICAL_OR",e[e.CONDITIONAL=15]="CONDITIONAL",e[e.ASSIGNMENT=16]="ASSIGNMENT",e[e.YIELD=17]="YIELD",e[e.COMMA=18]="COMMA",e[e.NONE=99]="NONE"})(n||(n={}));var U=class extends l.CodeGenerator$$module$build$src$core$generator{constructor(e="JavaScript"){super(e),this.ORDER_OVERRIDES=[[n.FUNCTION_CALL,n.MEMBER],[n.FUNCTION_CALL,n.FUNCTION_CALL],[n.MEMBER,n.MEMBER],[n.MEMBER,n.FUNCTION_CALL],[n.LOGICAL_NOT,n.LOGICAL_NOT],[n.MULTIPLICATION,n.MULTIPLICATION],[n.ADDITION,n.ADDITION],[n.LOGICAL_AND,n.LOGICAL_AND],[n.LOGICAL_OR,n.LOGICAL_OR]],this.isInitialized=!1;for(const t in n)e=n[t],typeof e!="string"&&(this["ORDER_"+t]=e);this.addReservedWords("break,case,catch,class,const,continue,debugger,default,delete,do,else,export,extends,finally,for,function,if,import,in,instanceof,new,return,super,switch,this,throw,try,typeof,var,void,while,with,yield,enum,implements,interface,let,package,private,protected,public,static,await,null,true,false,arguments,"+Object.getOwnPropertyNames(globalThis).join(","))}init(e){super.init(e),this.nameDB_?this.nameDB_.reset():this.nameDB_=new l.Names$$module$build$src$core$names(this.RESERVED_WORDS_),this.nameDB_.setVariableMap(e.getVariableMap()),this.nameDB_.populateVariables(e),this.nameDB_.populateProcedures(e);const t=[];var r=l.allDeveloperVariables$$module$build$src$core$variables(e);for(let o=0;o<r.length;o++)t.push(this.nameDB_.getName(r[o],l.NameType$$module$build$src$core$names.DEVELOPER_VARIABLE));for(e=l.allUsedVarModels$$module$build$src$core$variables(e),r=0;r<e.length;r++)t.push(this.nameDB_.getName(e[r].getId(),l.NameType$$module$build$src$core$names.VARIABLE));t.length&&(this.definitions_.variables="var "+t.join(", ")+";"),this.isInitialized=!0}finish(e){const t=Object.values(this.definitions_);return super.finish(e),this.isInitialized=!1,this.nameDB_.reset(),t.join(`

`)+`


`+e}scrubNakedValue(e){return e+`;
`}quote_(e){return e=e.replace(/\\/g,"\\\\").replace(/\n/g,`\\
`).replace(/'/g,"\\'"),"'"+e+"'"}multiline_quote_(e){return e.split(/\n/g).map(this.quote_).join(` + '\\n' +
`)}scrub_(e,t,r=!1){let o="";if(!e.outputConnection||!e.outputConnection.targetConnection){var s=e.getCommentText();s&&(s=l.wrap$$module$build$src$core$utils$string(s,this.COMMENT_WRAP-3),o+=this.prefixLines(s+`
`,"// "));for(let i=0;i<e.inputList.length;i++)e.inputList[i].type===l.inputTypes$$module$build$src$core$inputs$input_types.VALUE&&(s=e.inputList[i].connection.targetBlock())&&(s=this.allNestedComments(s))&&(o+=this.prefixLines(s,"// "))}return e=e.nextConnection&&e.nextConnection.targetBlock(),r=r?"":this.blockToCode(e),o+t+r}getAdjusted(e,t,r=0,o=!1,s=n.NONE){e.workspace.options.oneBasedIndex&&r--;const i=e.workspace.options.oneBasedIndex?"1":"0";let u=s;return 0<r?u=n.ADDITION:0>r?u=n.SUBTRACTION:o&&(u=n.UNARY_NEGATION),e=this.valueToCode(e,t,u)||i,r===0&&!o?e:l.isNumber$$module$build$src$core$utils$string(e)?(e=String(Number(e)+r),o&&(e=String(-Number(e))),e):(0<r?e=`${e} + ${r}`:0>r&&(e=`${e} - ${-r}`),o&&(e=r?`-(${e})`:`-${e}`),Math.floor(s)>=Math.floor(u)&&(e=`(${e})`),e)}},_={};_.colour_blend=W,_.colour_picker=y,_.colour_random=X,_.colour_rgb=H;var x=function(e,t,r){return t==="FIRST"?"0":t==="FROM_END"?e+".length - 1 - "+r:t==="LAST"?e+".length - 1":r},$={};$.lists_create_empty=Y,$.lists_create_with=q,$.lists_getIndex=Z,$.lists_getSublist=te,$.lists_indexOf=K,$.lists_isEmpty=z,$.lists_length=J,$.lists_repeat=Q,$.lists_reverse=oe,$.lists_setIndex=ee,$.lists_sort=re,$.lists_split=ne;var T={};T.controls_if=f,T.controls_ifelse=f,T.logic_boolean=le,T.logic_compare=se,T.logic_negate=ue,T.logic_null=ae,T.logic_operation=ie,T.logic_ternary=ce;var N={};N.controls_flow_statements=Ne,N.controls_for=de,N.controls_forEach=Te,N.controls_repeat=R,N.controls_repeat_ext=R,N.controls_whileUntil=$e;var c={};c.math_arithmetic=_e,c.math_atan2=ve,c.math_change=Ae,c.math_constant=Ie,c.math_constrain=pe,c.math_modulo=ge,c.math_number=Ee,c.math_number_property=Oe,c.math_on_list=me,c.math_random_float=Le,c.math_random_int=Ce,c.math_round=C,c.math_single=C,c.math_trig=C;var E={};E.procedures_callnoreturn=fe,E.procedures_callreturn=Me,E.procedures_defnoreturn=h,E.procedures_defreturn=h,E.procedures_ifreturn=Re;var Xe=/^\s*'([^']|\\')*'\s*$/,A=function(e){return Xe.test(e)?[e,n.ATOMIC]:["String("+e+")",n.FUNCTION_CALL]},j=function(e,t,r){return t==="FIRST"?"0":t==="FROM_END"?e+".length - 1 - "+r:t==="LAST"?e+".length - 1":r},a={};a.text=he,a.text_append=De,a.text_changeCase=be,a.text_charAt=Ve,a.text_count=we,a.text_getSubstring=Be,a.text_indexOf=je,a.text_isEmpty=xe,a.text_join=Se,a.text_length=Ue,a.text_multiline=Fe,a.text_print=ke,a.text_prompt=F,a.text_prompt_ext=F,a.text_replace=Ge,a.text_reverse=ye,a.text_trim=Pe;var L={};L.variables_get=S,L.variables_set=D;var v={};v.variables_get_dynamic=S,v.variables_set_dynamic=D;var V=new U,B=Object.assign({},_,$,T,N,c,E,a,L,v);for(const e in B)V.forBlock[e]=B[e];var I={};return I.JavascriptGenerator=U,I.Order=n,I.javascriptGenerator=V,I.__namespace__=l,I})}(M)),M.exports}(function(p,G){(function(O,l){p.exports=l(We,Ye())})(k,function(O,l){/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */return l})})(w);var Qe=w.exports;export{Qe as j};
