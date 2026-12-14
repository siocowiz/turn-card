import math,sys
def P(a,r,c=54):
    t=math.radians(a);return (c+r*math.cos(t),c+r*math.sin(t))
def f(p):return f"{p[0]:.2f} {p[1]:.2f}"
def arrow(r=29.5,w=5.2,start=-58,end=206,head=9.5,hw=6.6):
    s=P(start,r);e=P(end,r)
    large=1 if (end-start)%360>180 else 0
    arc=f'<path d="M{f(s)} A{r} {r} 0 {large} 1 {f(e)}" fill="none" stroke="url(#gold)" stroke-width="{w}" stroke-linecap="round"/>'
    t=math.radians(end);tx,ty=-math.sin(t),math.cos(t);rx,ry=math.cos(t),math.sin(t)
    ex,ey=e
    tip=(ex+tx*head,ey+ty*head);b1=(ex+rx*hw,ey+ry*hw);b2=(ex-rx*hw,ey-ry*hw)
    hd=f'<path d="M{f(tip)} L{f(b1)} L{f(b2)} Z" fill="#f2cd78" stroke="#f2cd78" stroke-width="2.2" stroke-linejoin="round"/>'
    return arc+hd
T='M45.2 42.2h17.6a1.6 1.6 0 0 1 1.6 1.6v3.4a1.6 1.6 0 0 1-1.6 1.6h-5.2v17.4a1.6 1.6 0 0 1-1.6 1.6h-3.8a1.6 1.6 0 0 1-1.6-1.6V48.8h-5.4a1.6 1.6 0 0 1-1.6-1.6v-3.4a1.6 1.6 0 0 1 1.6-1.6Z'
defs='''<defs>
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8dc98"/><stop offset=".5" stop-color="#e6b450"/><stop offset="1" stop-color="#b98429"/></linearGradient>
<linearGradient id="card" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#eee0c4"/></linearGradient>
<linearGradient id="ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23262e"/><stop offset="1" stop-color="#0f1115"/></linearGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.6" flood-color="#000" flood-opacity=".55"/></filter>
</defs>'''
def fg():
    card=f'''<g filter="url(#sh)">
<g transform="rotate(9 56 56)"><rect x="40" y="34" width="30" height="41" rx="4.6" fill="#3a3324"/><rect x="40" y="34" width="30" height="41" rx="4.6" fill="none" stroke="#e6b450" stroke-opacity=".55" stroke-width="1"/></g>
<g transform="rotate(-7 54 55)"><rect x="38.5" y="34" width="31" height="42" rx="4.8" fill="url(#card)"/>
<rect x="41" y="36.5" width="26" height="37" rx="3" fill="none" stroke="#c99a45" stroke-opacity=".7" stroke-width=".8"/>
<path d="{T}" fill="url(#ink)" transform="translate(0 1.5)"/>
<path d="M43.6 39.2l1.3 1.3-1.3 1.3-1.3-1.3Z M64.4 69.2l1.3 1.3-1.3 1.3-1.3-1.3Z" fill="#c99a45"/></g></g>'''
    return arrow()+card
def bg():
    return '''<defs><radialGradient id="glow" cx=".5" cy=".46" r=".62"><stop offset="0" stop-color="#3a3222"/><stop offset=".45" stop-color="#1b1d23"/><stop offset="1" stop-color="#0b0d11"/></radialGradient></defs><rect width="108" height="108" fill="url(#glow)"/>'''
def mono():
    s=fg().replace('url(#gold)','#fff').replace('#f0c66a','#fff')
    # simple silhouette: arrow + card with T cut out
    return arrow().replace('url(#gold)','#fff').replace('#f0c66a','#fff')+f'<g transform="rotate(-7 54 55)"><mask id="m"><rect width="108" height="108" fill="#fff"/><path d="{T}" fill="#000" transform="translate(0 1.5)"/></mask><rect x="38.5" y="34" width="31" height="42" rx="4.8" fill="#fff" mask="url(#m)"/></g>'
svg=lambda body,d=defs:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">{d}{body}</svg>'
open('fg.svg','w').write(svg(fg()))
open('bg.svg','w').write(svg(bg(),''))
open('full.svg','w').write(svg(bg().replace('id="glow"','id="glow"')+fg(),defs.replace('</defs>','')+bg().split('<defs>')[1].split('</defs>')[0]+'</defs>').replace(bg().split('</defs>')[0]+'</defs>',''))
open('mark.svg','w').write(open('full.svg').read().replace('viewBox="0 0 108 108"','viewBox="17 17 74 74"'))
open('mono.svg','w').write(svg(mono(),''))
