// ════════════════════════════════════
//  State
// ════════════════════════════════════
let map, infoWin, dirService;
const incidents = {};
const markers   = {};
let activeFilter = 'all', searchQuery = '';

let dirRenderers      = [];
let lastDirResult     = null;
let selectedRouteIdx  = 0;
let routeIncidentData = [];

const COLORS = { critical:'#ef4444', high:'#f97316', medium:'#eab308', low:'#22c55e' };
const DELAY  = { critical:15, high:8, medium:3 };

// ════════════════════════════════════
//  Map init (Google Maps callback)
// ════════════════════════════════════
function initMap() {
    map = new google.maps.Map(document.getElementById('map'), {
        center:{lat:45.943,lng:24.967}, zoom:7,
        disableDefaultUI:true,
        zoomControl:true,
        zoomControlOptions:{position:google.maps.ControlPosition.RIGHT_CENTER},
        styles:[
            {elementType:'geometry',           stylers:[{color:'#0d1829'}]},
            {elementType:'labels.text.fill',   stylers:[{color:'#64748b'}]},
            {elementType:'labels.text.stroke', stylers:[{color:'#060d1a'}]},
            {featureType:'road',elementType:'geometry',                   stylers:[{color:'#1a2744'}]},
            {featureType:'road.highway',elementType:'geometry',           stylers:[{color:'#1e3055'}]},
            {featureType:'road',elementType:'labels.text.fill',           stylers:[{color:'#475569'}]},
            {featureType:'road.highway',elementType:'labels.text.fill',   stylers:[{color:'#64748b'}]},
            {featureType:'water',elementType:'geometry',                  stylers:[{color:'#060d18'}]},
            {featureType:'poi',  stylers:[{visibility:'off'}]},
            {featureType:'transit',stylers:[{visibility:'off'}]},
            {featureType:'administrative',elementType:'geometry',         stylers:[{color:'#162032'}]},
            {featureType:'administrative.country',elementType:'geometry.stroke',stylers:[{color:'#1e3055'}]},
            {featureType:'administrative.locality',elementType:'labels.text.fill',stylers:[{color:'#3a5070'}]},
            {featureType:'landscape',elementType:'geometry',              stylers:[{color:'#0a1320'}]},
        ]
    });

    infoWin    = new google.maps.InfoWindow({maxWidth:260});
    dirService = new google.maps.DirectionsService();
    injectPopupCSS();
    initAutocomplete();
    Object.values(incidents).forEach(placeMarker);
}

function injectPopupCSS() {
    const s = document.createElement('style');
    s.textContent = `
        .gm-style-iw-c{background:#0d1829!important;border:1px solid #334155!important;
            border-radius:10px!important;box-shadow:0 8px 28px rgba(0,0,0,.7)!important;padding:0!important}
        .gm-style-iw-d{overflow:hidden!important}
        .gm-style-iw-t::after{background:linear-gradient(45deg,#0d1829 50%,transparent 51%)!important}
        .gm-ui-hover-effect{filter:invert(1) opacity(.4)!important;top:4px!important;right:4px!important}
        .iw{padding:13px 15px}
        .iw-tag{font-size:.62rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px}
        .iw-loc{font-size:.87rem;font-weight:600;color:#e2e8f0;margin-bottom:3px}
        .iw-desc{font-size:.74rem;color:#64748b;margin-bottom:6px}
        .iw-time{font-size:.65rem;color:#334155}
    `;
    document.head.appendChild(s);
}

// ════════════════════════════════════
//  Autocomplete
// ════════════════════════════════════
function initAutocomplete() {
    const opts = {componentRestrictions:{country:'ro'},fields:['geometry','name','formatted_address']};
    const acO  = new google.maps.places.Autocomplete(document.getElementById('origin'), opts);
    const acD  = new google.maps.places.Autocomplete(document.getElementById('dest'),   opts);
    acO.addListener('place_changed', () => toggleClear('origin'));
    acD.addListener('place_changed', () => toggleClear('dest'));
}

// ════════════════════════════════════
//  Incident markers (pulsing SVG)
// ════════════════════════════════════
function makeSvgIcon(severity) {
    const color = COLORS[severity] || '#94a3b8';
    const sz    = {critical:11,high:9,medium:8,low:7}[severity] || 7;
    const c = sz*1.5, W = sz*3;
    const pulse = severity==='critical'||severity==='high';
    const dur   = severity==='critical'?'1.3s':'2s';
    const ring  = pulse ? `
        <circle cx="${c}" cy="${c}" r="${sz*.9}" fill="${color}" opacity=".3">
            <animate attributeName="r"       values="${sz*.9};${sz*2.1};${sz*.9}" dur="${dur}" repeatCount="indefinite"/>
            <animate attributeName="opacity" values=".4;0;.4"                    dur="${dur}" repeatCount="indefinite"/>
        </circle>` : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}">
        ${ring}
        <circle cx="${c}" cy="${c}" r="${sz*.62}" fill="${color}" stroke="white" stroke-width="2"/>
    </svg>`;
    return {
        url:'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg),
        scaledSize:new google.maps.Size(W,W),
        anchor:new google.maps.Point(c,c)
    };
}

function placeMarker(inc) {
    if (!map) return;
    if (markers[inc.id]) markers[inc.id].setMap(null);
    const m = new google.maps.Marker({
        position:{lat:inc.latitude,lng:inc.longitude},
        map, title:inc.location, icon:makeSvgIcon(inc.severity), optimized:false
    });
    m.addListener('click',()=>openPopup(inc,m));
    markers[inc.id] = m;
    m.setVisible(passesFilter(inc));
}

function openPopup(inc, m) {
    const color = COLORS[inc.severity]||'#94a3b8';
    infoWin.setContent(`<div class="iw">
        <div class="iw-tag" style="color:${color}">${inc.status}</div>
        <div class="iw-loc">${inc.location}</div>
        <div class="iw-desc">${inc.description}</div>
        <div class="iw-time">⏱ ${timeAgo(inc.timestamp)}</div>
    </div>`);
    infoWin.open({anchor:m,map});
}

// ════════════════════════════════════
//  Route planning
// ════════════════════════════════════
function calcRoutes() {
    const o = document.getElementById('origin').value.trim();
    const d = document.getElementById('dest').value.trim();
    if (!o||!d) { showError('Completează ambele câmpuri.'); return; }

    document.getElementById('calc-btn').disabled = true;
    document.getElementById('calc-btn').textContent = 'Se calculează...';
    hideError();

    dirService.route({
        origin:o, destination:d,
        travelMode:'DRIVING',
        provideRouteAlternatives:true,
        region:'ro',
        avoidHighways:false,
        avoidTolls:false
    }, (result, status) => {
        document.getElementById('calc-btn').disabled = false;
        document.getElementById('calc-btn').textContent = 'Calculează rute';
        if (status !== 'OK') { showError(statusMsg(status)); return; }
        processRoutes(result);
    });
}

function processRoutes(result) {
    lastDirResult = result;
    dirRenderers.forEach(r=>r.setMap(null));
    dirRenderers = [];

    const routes = result.routes;
    routeIncidentData = routes.map(route => getTrafficOnRoute(route));
    const delays = routeIncidentData.map(inc => calcDelay(inc));
    selectedRouteIdx = delays.indexOf(Math.min(...delays));

    routes.forEach((_,i) => {
        const sel = i===selectedRouteIdx;
        const r = new google.maps.DirectionsRenderer({
            map, directions:result, routeIndex:i, suppressMarkers:false,
            polylineOptions:{
                strokeColor:  sel?'#4285f4':'#334155',
                strokeWeight: sel?6:4,
                strokeOpacity:sel?0.9:0.4,
                zIndex:       sel?20:5
            }
        });
        dirRenderers.push(r);
    });

    map.fitBounds(result.routes[selectedRouteIdx].bounds, {top:40,right:40,bottom:40,left:40});

    document.getElementById('route-placeholder').style.display='none';
    document.getElementById('clear-route-btn').style.display='flex';
    document.getElementById('route-summary').style.display='block';
    document.getElementById('route-summary').textContent =
        `${routes.length} rut${routes.length===1?'ă':'e'} găsite · trafic din date live`;

    renderRouteCards();
}

function selectRoute(i) {
    if (!lastDirResult) return;
    selectedRouteIdx = i;
    dirRenderers.forEach((r,j)=>{
        const sel = j===i;
        r.setOptions({polylineOptions:{
            strokeColor:  sel?'#4285f4':'#334155',
            strokeWeight: sel?6:4,
            strokeOpacity:sel?0.9:0.4,
            zIndex:       sel?20:5
        }});
    });
    map.fitBounds(lastDirResult.routes[i].bounds,{top:40,right:40,bottom:40,left:40});
    renderRouteCards();
}

function renderRouteCards() {
    if (!lastDirResult) return;
    const container = document.getElementById('route-cards');
    const routes    = lastDirResult.routes;
    const delays    = routeIncidentData.map(calcDelay);
    const bestIdx   = delays.indexOf(Math.min(...delays));
    const letters   = ['A','B','C'];
    const lcols     = ['#4285f4','#34a853','#fbbc04'];

    container.innerHTML = routes.map((route,i) => {
        const leg    = route.legs[0];
        const incs   = routeIncidentData[i];
        const delay  = delays[i];
        const isBest = i===bestIdx;
        const isSel  = i===selectedRouteIdx;

        const crits = incs.filter(x=>x.severity==='critical');
        const highs = incs.filter(x=>x.severity==='high');
        const meds  = incs.filter(x=>x.severity==='medium');

        let trafficHTML = '';
        if (!crits.length && !highs.length && !meds.length) {
            trafficHTML = `<div class="no-traffic">✔ Fără incidente pe traseu</div>`;
        } else {
            if (crits.length) trafficHTML += `<div class="tinc critical"><div class="tdot" style="background:#ef4444"></div>${crits.length} blocat${crits.length>1?'e':''}</div>`;
            if (highs.length) trafficHTML += `<div class="tinc high"><div class="tdot" style="background:#f97316"></div>${highs.length} congest.</div>`;
            if (meds.length)  trafficHTML += `<div class="tinc medium"><div class="tdot" style="background:#eab308"></div>${meds.length} intens</div>`;
        }

        const delayHTML = delay>0
            ? `<div class="rcard-delay">+${delay} min întârziere estimată</div>`
            : `<div class="rcard-nodelay">Fără întârzieri semnificative</div>`;

        const steps = leg.steps.map(s=>{
            const icon = maneuverIcon(s.maneuver);
            const txt  = s.instructions.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
            return `<div class="turn-step">
                <div class="turn-icon">${icon}</div>
                <div>
                    <div class="turn-txt">${txt}</div>
                    <div class="turn-dist">${s.distance.text}</div>
                </div>
            </div>`;
        }).join('');

        return `<div class="rcard${isSel?' selected':''}" onclick="selectRoute(${i})">
            <div class="rcard-top">
                <div class="route-letter" style="background:${lcols[i]||'#64748b'}22;color:${lcols[i]||'#64748b'};border:1.5px solid ${lcols[i]||'#64748b'}44">
                    ${letters[i]||i+1}
                </div>
                <div class="rcard-meta">
                    <div class="rcard-time">${leg.duration.text}</div>
                    <div class="rcard-dist">${leg.distance.text} · Via ${shortVia(route)}</div>
                </div>
                ${isBest?`<span class="badge-best">Recomandat</span>`:delay>10?`<span class="badge-slow">Trafic greu</span>`:''}
            </div>
            <div class="rcard-traffic">${trafficHTML}</div>
            ${delayHTML}
            <button class="turns-toggle" onclick="toggleTurns(event,this)">Indicații de conducere</button>
            <div class="turns-list">${steps}</div>
        </div>`;
    }).join('');
}

function toggleTurns(e, btn) {
    e.stopPropagation();
    const list = btn.nextElementSibling;
    const open = list.style.display==='block';
    list.style.display = open?'none':'block';
    btn.classList.toggle('open',!open);
}

// ── Traffic analysis on route ──
function getTrafficOnRoute(route) {
    const path   = route.overview_path;
    const result = [];
    for (const inc of Object.values(incidents)) {
        if (inc.severity==='low') continue;
        for (const pt of path) {
            if (haversine(pt.lat(),pt.lng(),inc.latitude,inc.longitude)<0.8) {
                result.push(inc);
                break;
            }
        }
    }
    return result;
}

function calcDelay(incList) {
    return incList.reduce((sum,inc)=>sum+(DELAY[inc.severity]||0),0);
}

function haversine(lat1,lon1,lat2,lon2) {
    const R=6371, dL=(lat2-lat1)*Math.PI/180, dO=(lon2-lon1)*Math.PI/180;
    const a=Math.sin(dL/2)**2+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dO/2)**2;
    return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}

function shortVia(route) { return route.summary || 'traseu alternativ'; }

function maneuverIcon(m) {
    const icons = {
        'turn-right':'↱','turn-sharp-right':'↱','turn-slight-right':'↗',
        'turn-left':'↰','turn-sharp-left':'↰','turn-slight-left':'↖',
        'straight':'↑','merge':'⤵','ramp-left':'↖','ramp-right':'↗',
        'fork-left':'↰','fork-right':'↱','ferry':'⛴','ferry-train':'🚂',
        'roundabout-left':'↺','roundabout-right':'↻',
        'uturn-left':'↩','uturn-right':'↪',
    };
    return icons[m]||'→';
}

function clearRoute() {
    dirRenderers.forEach(r=>r.setMap(null));
    dirRenderers=[];
    lastDirResult=null;
    routeIncidentData=[];
    document.getElementById('route-placeholder').style.display='flex';
    document.getElementById('route-cards').innerHTML='';
    document.getElementById('route-summary').style.display='none';
    document.getElementById('clear-route-btn').style.display='none';
    resetView();
}

// ── Input helpers ──
function clearInput(id) {
    document.getElementById(id).value='';
    document.getElementById('clr-'+id).classList.remove('show');
}

function toggleClear(id) {
    const v = document.getElementById(id).value;
    document.getElementById('clr-'+id).classList.toggle('show',v.length>0);
}

['origin','dest'].forEach(id=>{
    document.getElementById(id).addEventListener('input',()=>toggleClear(id));
});

function swapInputs() {
    const o=document.getElementById('origin'), d=document.getElementById('dest');
    [o.value,d.value]=[d.value,o.value];
    toggleClear('origin'); toggleClear('dest');
}

function useMyLocation() {
    if (!navigator.geolocation) { showError('Geolocalizarea nu este suportată.'); return; }
    navigator.geolocation.getCurrentPosition(pos=>{
        const {latitude:lat,longitude:lng} = pos.coords;
        const gc = new google.maps.Geocoder();
        gc.geocode({location:{lat,lng},region:'ro'},(res,st)=>{
            const val = (st==='OK'&&res[0]) ? res[0].formatted_address : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
            document.getElementById('origin').value = val;
            toggleClear('origin');
        });
    }, ()=>showError('Nu s-a putut obține locația.'));
}

function showError(msg) {
    const el=document.getElementById('route-error');
    el.textContent=msg; el.style.display='block';
    setTimeout(()=>el.style.display='none',5000);
}
function hideError() { document.getElementById('route-error').style.display='none'; }

function statusMsg(s) {
    return {
        NOT_FOUND:'Adresă negăsită.',
        ZERO_RESULTS:'Nicio rută găsită.',
        MAX_WAYPOINTS_EXCEEDED:'Prea multe puncte intermediare.',
        INVALID_REQUEST:'Cerere invalidă.',
        OVER_DAILY_LIMIT:'Limita API depășită.',
        REQUEST_DENIED:'Cheie API invalidă.'
    }[s]||'Eroare la calculul rutei.';
}

// ════════════════════════════════════
//  Tabs
// ════════════════════════════════════
document.querySelectorAll('.tab').forEach(t=>{
    t.addEventListener('click',()=>{
        document.querySelectorAll('.tab,.panel').forEach(el=>el.classList.remove('active'));
        t.classList.add('active');
        document.getElementById('panel-'+t.dataset.tab).classList.add('active');
    });
});

// ════════════════════════════════════
//  Incident data helpers
// ════════════════════════════════════
function addOrUpdate(inc, animate) {
    incidents[inc.id]=inc;
    placeMarker(inc);
    if (lastDirResult) {
        routeIncidentData = lastDirResult.routes.map(getTrafficOnRoute);
        renderRouteCards();
    }
    renderList(animate?inc.id:null);
    renderStats();
    document.getElementById('lu').textContent=new Date().toLocaleTimeString('ro-RO');
    if (animate) { showToast(inc); flashBadge(); }
}

function remove(id) {
    if (markers[id]){markers[id].setMap(null);delete markers[id];}
    delete incidents[id];
    if (lastDirResult){routeIncidentData=lastDirResult.routes.map(getTrafficOnRoute);renderRouteCards();}
    renderList(null);renderStats();
}

function passesFilter(inc) {
    const q=searchQuery.toLowerCase();
    return (activeFilter==='all'||inc.severity===activeFilter) &&
           (!q||inc.location.toLowerCase().includes(q));
}

// ── Filters ──
document.querySelectorAll('.fb').forEach(b=>{
    b.addEventListener('click',()=>{
        document.querySelectorAll('.fb').forEach(x=>x.classList.remove('active'));
        b.classList.add('active');
        activeFilter=b.dataset.f;
        Object.values(incidents).forEach(inc=>{
            if(markers[inc.id]) markers[inc.id].setVisible(passesFilter(inc));
        });
        renderList(null);
    });
});

document.getElementById('search').addEventListener('input',e=>{
    searchQuery=e.target.value;
    Object.values(incidents).forEach(inc=>{
        if(markers[inc.id]) markers[inc.id].setVisible(passesFilter(inc));
    });
    renderList(null);
});

function renderStats() {
    const all=Object.values(incidents);
    animNum('s-total',all.length);
    animNum('s-crit', all.filter(i=>i.severity==='critical').length);
    animNum('s-high', all.filter(i=>i.severity==='high').length);
    animNum('s-med',  all.filter(i=>i.severity==='medium').length);
    document.getElementById('fc-all').textContent  =all.length;
    document.getElementById('fc-crit').textContent =all.filter(i=>i.severity==='critical').length;
    document.getElementById('fc-high').textContent =all.filter(i=>i.severity==='high').length;
    document.getElementById('fc-med').textContent  =all.filter(i=>i.severity==='medium').length;
    document.getElementById('fc-low').textContent  =all.filter(i=>i.severity==='low').length;
}

function renderList(newId) {
    const list=document.getElementById('list');
    const q=searchQuery.toLowerCase();
    const vis=Object.values(incidents)
        .filter(i=>(activeFilter==='all'||i.severity===activeFilter)&&(!q||i.location.toLowerCase().includes(q)))
        .sort((a,b)=>new Date(b.timestamp)-new Date(a.timestamp));
    if (!vis.length){list.innerHTML='<div class="empty">Nicio alertă pentru filtrele selectate</div>';return;}
    list.innerHTML=vis.map(inc=>`
        <div class="card ${inc.severity}${newId===inc.id?' new-anim':''}" onclick="focusInc('${inc.id}')">
            <div class="row1">
                <span class="cs">${inc.status}</span>
                <span class="ct">${timeAgo(inc.timestamp)}</span>
            </div>
            <div class="cl">${inc.location}</div>
            <div class="cd">${inc.description}</div>
        </div>`).join('');
}

function focusInc(id) {
    const inc=incidents[id];
    if (!inc||!map) return;
    map.panTo({lat:inc.latitude,lng:inc.longitude}); map.setZoom(14);
    if (markers[id]) openPopup(inc,markers[id]);
}

function resetView() {
    if(map){map.panTo({lat:45.943,lng:24.967});map.setZoom(7);infoWin&&infoWin.close();}
}

// ════════════════════════════════════
//  UI helpers
// ════════════════════════════════════
function showToast(inc) {
    const color=COLORS[inc.severity]||'#94a3b8';
    const tc=document.getElementById('toasts');
    const d=document.createElement('div');
    d.className='toast';
    d.style.borderLeftColor=color;
    d.innerHTML=`<span class="ts-x">✕</span>
        <div class="ts-tag" style="color:${color}">🔴 ${inc.status}</div>
        <div class="ts-loc">${inc.location}</div>
        <div class="ts-desc">${inc.description}</div>`;
    d.querySelector('.ts-x').addEventListener('click',e=>{e.stopPropagation();dismiss(d);});
    d.addEventListener('click',()=>{focusInc(inc.id);dismiss(d);});
    tc.appendChild(d);
    while(tc.children.length>4) tc.firstChild.remove();
    setTimeout(()=>dismiss(d),5000);
}

function dismiss(el){
    if(!el.parentNode) return;
    el.style.animation='tOut .25s forwards';
    setTimeout(()=>el.remove(),250);
}

function flashBadge(){
    const b=document.getElementById('badge');
    b.style.display='inline-block';
    clearTimeout(b._t);
    b._t=setTimeout(()=>b.style.display='none',3000);
}

const _ct={};
function animNum(id,to){
    const el=document.getElementById(id);
    const from=parseInt(el.textContent)||0;
    if(from===to) return;
    clearInterval(_ct[id]);
    const step=to>from?1:-1, delay=Math.max(16,Math.floor(250/Math.abs(to-from)));
    let cur=from;
    _ct[id]=setInterval(()=>{el.textContent=cur+=step;if(cur===to)clearInterval(_ct[id]);},delay);
}

function timeAgo(ts){
    const s=Math.floor((Date.now()-new Date(ts))/1000);
    if(s<10) return 'acum';
    if(s<60) return `${s}s`;
    if(s<3600) return `${Math.floor(s/60)}min`;
    return `${Math.floor(s/3600)}h`;
}

setInterval(()=>document.querySelectorAll('.card .ct').forEach(el=>{
    const id=el.closest('.card')?.getAttribute('onclick')?.match(/'(.+?)'/)?.[1];
    if(id&&incidents[id]) el.textContent=timeAgo(incidents[id].timestamp);
}),15000);

// ════════════════════════════════════
//  SignalR
// ════════════════════════════════════
const conn=new signalR.HubConnectionBuilder()
    .withUrl('/trafficHub')
    .withAutomaticReconnect()
    .build();

conn.on('InitialData', data=>data.forEach(i=>addOrUpdate(i,false)));
conn.on('TrafficUpdate', inc=>addOrUpdate(inc,true));
conn.on('RemoveIncident', id=>remove(id));
conn.onreconnecting(()=>setStatus('wait','Se reconectează...'));
conn.onreconnected(()=>setStatus('ok','Conectat — Date live'));
conn.onclose(()=>setStatus('err','Deconectat'));

function setStatus(cls,txt){
    document.getElementById('dot').className=cls;
    document.getElementById('stxt').textContent=txt;
}

(async function start(){
    try {
        await conn.start();
        setStatus('ok','Conectat — Date live');
    } catch {
        setStatus('err','Eroare conexiune');
        setTimeout(start,5000);
    }
})();
