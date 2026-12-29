// The drawing's motion. Used inside the element's shadow root and, with drawMascot(look, { animate: true }),
// inside the SVG itself, so an <img> of the SVG animates too.
export const MOTION_CSS = `
.m-move,.m-breath,.m-eyes,.m-arm-wave,.m-float,.m-zz,.m-dots circle,.m-confetti rect,.m-tear,.m-pop,.m-glow,.m-halo{transform-box:fill-box}
.m-breath{transform-origin:50% 100%;animation:breath 3.2s ease-in-out infinite}
.m-eyes{transform-origin:50% 50%;animation:blink 4.6s infinite}
.m-happy .m-move{animation:hop .7s ease-in-out infinite}
.m-celebrate .m-move{animation:jump .55s cubic-bezier(.3,.7,.4,1) infinite alternate}
.m-confused .m-move{transform-origin:50% 100%;animation:tilt 1.8s ease-in-out infinite}
.m-angry .m-move{animation:shake .25s linear infinite}
.m-sad .m-move{animation:sink 3s ease-in-out infinite}
.m-surprised .m-move{transform-origin:50% 100%;animation:startle .5s cubic-bezier(.3,1.6,.5,1) both}
.m-sleepy .m-breath{animation-duration:4.8s}
.m-sleepy .m-eyes,.m-happy .m-eyes,.m-celebrate .m-eyes,.m-love .m-eyes{animation:none}
.m-arm-wave{transform-origin:0% 100%;animation:wave .45s ease-in-out infinite alternate}
.m-float{animation:float 2.2s ease-in-out infinite}
.m-zz{animation:float 2.6s ease-in-out infinite}
.m-dots circle{animation:dot 1.2s infinite}
.m-dots circle:nth-child(2){animation-delay:.2s}.m-dots circle:nth-child(3){animation-delay:.4s}
.m-confetti rect{animation:fall 1.1s ease-in infinite}
.m-confetti rect:nth-child(2n){animation-delay:.35s}.m-confetti rect:nth-child(3n){animation-delay:.7s}
.m-tear{animation:tear 2s ease-in infinite}
.m-pop{animation:flash 1s ease-in-out infinite}
.m-glow{animation:glow 1.6s ease-in-out infinite}
.m-halo{animation:halo 2.8s ease-in-out infinite}
@keyframes breath{0%,100%{transform:scale(1,1)}50%{transform:scale(1.02,.975)}}
@keyframes blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes jump{from{transform:translateY(0)}to{transform:translateY(-12px)}}
@keyframes tilt{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-1.5px)}75%{transform:translateX(1.5px)}}
@keyframes sink{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}
@keyframes startle{0%{transform:scale(.9,1.1)}60%{transform:scale(1.06,.95)}100%{transform:none}}
@keyframes wave{from{transform:rotate(-14deg)}to{transform:rotate(16deg)}}
@keyframes float{0%,100%{transform:translateY(0);opacity:1}50%{transform:translateY(-6px);opacity:.75}}
@keyframes dot{0%,100%{opacity:.25}40%{opacity:1}}
@keyframes fall{from{transform:translateY(-6px) rotate(0)}to{transform:translateY(26px) rotate(160deg);opacity:0}}
@keyframes tear{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(10px);opacity:0}}
@keyframes flash{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes halo{0%,100%{transform:translateY(0)}50%{transform:translateY(-2.5px)}}
@keyframes glow{0%,100%{opacity:1}50%{opacity:.5}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;
