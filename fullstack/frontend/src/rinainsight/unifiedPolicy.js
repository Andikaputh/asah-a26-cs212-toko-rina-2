import {views} from './model.js';
// Presentation consumes only the server session response; backend remains authoritative.
export function applicationRole(principal){return principal?.role==='owner'?'admin':principal?.role;}
export function canOpenMarket(p){return p?.authenticated===true&&p.status==='active'&&['admin','owner'].includes(p.role)&&Array.isArray(p.permissions)&&p.permissions.includes('market:read');}
export function registerMarketRoute(groups){if(!groups.dashboard.views.some(v=>v[0]==='rina'))groups.dashboard.views.push(['rina','Analisis Pasar AI','market:read']);}
export function marketTaskURL(current,view){if(!(view in views))throw Error('INVALID_MARKET_VIEW');const url=new URL(current);url.searchParams.set('rina',view);return url;}
