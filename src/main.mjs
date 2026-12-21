import {createInput} from './mobile/input.mjs';
import {bindControls} from './mobile/bind-controls.mjs';
import {detectGraphics} from './graphics/capabilities.mjs';
const input=createInput();bindControls(document.querySelector('#controls'),input);const status=document.querySelector('#status');const caps=detectGraphics(document.createElement('canvas'));status.textContent=caps.webgl2?'WebGL 2 verfügbar – 3D-Engine noch nicht eingebunden.':'WebGL 2 nicht verfügbar.';
