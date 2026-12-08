import './common.js';
import '../css/nosotros.css';
import { mapShapes, renderSvg } from './iso.js';

const map = document.getElementById('map');
if (map) renderSvg(map, mapShapes({ s: 30, ox: 300, oy: 120 }));
