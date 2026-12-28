// Before React and editor assets, preserve already-used native controls.
const rememberNative=e=>{const t=e.target;if(t instanceof HTMLTextAreaElement&&!t.hidden&&t.matches('textarea[data-vico-publication-max-bytes]'))t.setAttribute('data-vico-native-interacted','')};
document.addEventListener('focusin',rememberNative,true);document.addEventListener('input',rememberNative,true);
