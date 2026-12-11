/* The live-game HUD is visual only. It never changes world state, pause, save, or movement. */
(()=>{
"use strict";
const labels=Object.freeze({
 ar:["إخفاء أيقونات اللعب","إظهار أيقونات اللعب"],
 en:["Hide gameplay icons","Show gameplay icons"],
 fr:["Masquer les icônes de jeu","Afficher les icônes de jeu"],
 es:["Ocultar los iconos del juego","Mostrar los iconos del juego"],
 pt:["Ocultar os ícones do jogo","Mostrar os ícones do jogo"],
 de:["Spielsymbole ausblenden","Spielsymbole einblenden"],
 it:["Nascondi le icone di gioco","Mostra le icone di gioco"],
 ru:["Скрыть игровые значки","Показать игровые значки"],
 tr:["Oyun simgelerini gizle","Oyun simgelerini göster"],
 id:["Sembunyikan ikon permainan","Tampilkan ikon permainan"],
 vi:["Ẩn biểu tượng trong game","Hiện biểu tượng trong game"],
 th:["ซ่อนไอคอนเกม","แสดงไอคอนเกม"],
 hi:["गेम के आइकन छिपाएँ","गेम के आइकन दिखाएँ"],
 bn:["গেমের আইকন লুকান","গেমের আইকন দেখান"],
 ja:["ゲーム内アイコンを非表示","ゲーム内アイコンを表示"],
 ko:["게임 아이콘 숨기기","게임 아이콘 표시"],
 zh:["隐藏游戏图标","显示游戏图标"],
 sw:["Ficha aikoni za mchezo","Onyesha aikoni za mchezo"],
 nl:["Spelpictogrammen verbergen","Spelpictogrammen tonen"],
 pl:["Ukryj ikony gry","Pokaż ikony gry"]
});
let controls=null,hidden=false;
function label(){
 const {button}=controls??{};if(!button)return;
 const code=window.ShelterI18n?.getLanguage?.()??document.documentElement?.lang;
 const [hide,show]=labels[code]??labels.en;
 // Toggle buttons keep a stable accessible name; title describes the next action for mouse users.
 button.setAttribute("aria-label",hide);button.title=hidden?show:hide;
 button.setAttribute("aria-pressed",String(hidden));
}
function set(value,{manual=false}={}){
 if(!controls)return false;
 const next=value===true;
 if(manual&&(!controls.canToggle()||next===hidden))return false;
 if(next&&!hidden)controls.releaseAttack();
 hidden=next;
 controls.screen.classList.toggle("play-hud-hidden",hidden);
 label();return true;
}
const reset=()=>set(false);
function shortcut(event){
 if(!controls||event?.repeat||event?.altKey||event?.ctrlKey||event?.metaKey||event?.shiftKey)return false;
 if(event.code==="KeyH"||(event.key==="Escape"&&hidden))return set(event.key==="Escape"?false:!hidden,{manual:true});
 return false;
}
function mount({screen,button,canToggle=()=>true,releaseAttack=()=>{}}={}){
 if(!screen||!button||controls)return false;
 controls={screen,button,canToggle,releaseAttack};
 button.onclick=()=>set(!hidden,{manual:true});
 window.addEventListener("shelterlanguagechange",label);
 return reset();
}
window.LastShelterPlayHud=Object.freeze({mount,reset,shortcut,isHidden:()=>hidden});
})();
