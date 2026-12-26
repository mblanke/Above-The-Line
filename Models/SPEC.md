# Aircraft model specs

One JSON file per type in `specs/<slug>.json`. `kit/kit.js` builds it; `make.cjs` checks and draws it.
Read `specs/sopwith_camel.json` (aeroplane) and `examples/airship_layout_example.json` (airship) before writing one.

```bash
node Models/make.cjs sopwith_camel          # PASS/FAIL, and a four-view drawing in Models/out/sheets/<slug>.jpg
```

Guns and the propeller disc are left out when the check measures an aircraft.

**Frame, metres:** `x` aft from the nose, `y` to the pilot's right, `z` up. Put `z` = 0 near the thrust line. `mirror: true` copies a part to -y.

## Fields
- **Identity:** `slug` (= file name), `name`, `nation`, `side` (entente/central), `kind` (aeroplane, seaplane, flying_boat, airship, balloon), `role`, `service_from`, `service_to` ("YYYY-MM" or "YYYY"), `crew`, `engine`, `armament`.
- **dims:** `span`, `length`, `height`, `wing_area` in metres and m2, as published. Leave out what you can't find. `sources`: `[{for, url}]`. `confidence`: good (dimensions sourced and shape checked against a description or photo), fair (dimensions sourced, shape from general knowledge), low. `notes`: what is guessed; variants this model also covers.
- **livery:** `upper`, `lower`, `fuselage`, `belly`, `tail`, `rudder` colours; `camo`, `camo_under`, `fuselage_camo` = `{style: lozenge|bands|patches, colors: [...]}`; `marking` = roundel_gb, _fr, _be, _it, _ru, _us, star_us, cross_pattee (until about March 1918), cross_balken (after); `mark_upper`/`mark_lower` = wing names that carry it on top/underneath; `fuselage_mark` `{x, r}`.
- **bodies:** `{name, main, finish, color, sections: [[x, half_width, top, bottom, squareness]], y, z, mirror, open, smooth, belly, paint: [{from, to, color}]}`. Squareness 2 = ellipse, 4 = slab-sided box. Exactly one body has `main: true`. Use bodies for fuselage, cowls, nacelles, floats, hulls, booms, envelopes, gondolas. `open` leaves the ends off (cowls).
- **wings:** `{name, span, chord, tip_chord, x, z, root_y, dihedral, sweep, tip: round|square|raked|raked_neg|ellipse, tip_len, cutout: {half_width, depth}, thickness, camber, wash, mark_y, mark_r}`. `x`, `z` = leading edge at `root_y`. `raked`: trailing edge longer than leading. A tailplane modelled as a wing gets `tailplane: true`.
- **bays:** interplane struts and their wires: `{upper, lower, y | y_upper + y_lower, front, rear, front_lower, rear_lower, style: pair|N|V|I|X, wires, inner, r}`. `front`/`rear` are chord fractions.
- **rods:** `{pts: [[x,y,z],...], r, flat, finish, color, mirror, node: struts|gear}`. Cabane struts, undercarriage legs, axles, tail booms, skids. **cables:** `{pts, mirror}`.
- **surfaces:** flat tail parts. `{plane: h|v, pts, z | y, role: rudder|elevator, color, stripes, mark: {x,z,r}, smooth, thickness, dihedral, mirror}`. `h`: right half only, `[x, y]`, starting and ending near y = 0. `v`: whole outline, `[x, z]`.
- **engines:** `{type: rotary|radial|inline4|inline6|v8|v12, x, y, z, r, cyl, scale, mirror}`. Add one even when hidden by a cowl. **props:** `{x, y, z, d, blades, pusher, spinner: {r, len, color}, mirror}`.
- Engines are described in `ENGINES.md`.
- **wheels** `{x,y,z,d,mirror}`; **guns** `{x,y,z,kind: spandau|vickers|lewis|parabellum|schwarzlose|revelli|hotchkiss,aft,ring,ring_x,ring_z,elev,mirror,foster: [[x,z],...],fork: [x,z]}` (see `GUNS.md`); **cockpits** `{x,y,z,r,crew,faces: aft,screen}` with `z` = the fuselage top there; **boxes** `{x,y,z,size:[l,w,h],finish,color}` for radiators and bombs.
- Finishes: linen, doped, ply, wood, metal, paint, steel, dark, glass, leather.

## What good looks like
1. It passes the check. Never change a published figure to pass; change the shape.
2. **You can tell what it is from the silhouette.** Get right, in this order: wing layout and stagger, gap, tail shape, nose, strut pattern, undercarriage, then guns and paint.
3. Look at the drawing. Nothing floats, nothing pokes through, struts reach both wings, wheels hang below the propeller arc, the crew sits in the fuselage.
4. Dimensions come from a page you opened. Shapes are your own work from the facts: don't trace or copy anyone's drawing or model.
5. Can't find a figure? Say so. `confidence: low`, source `{"for": "...", "url": "UNSOURCED"}`. Never invent one.
