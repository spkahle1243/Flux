import sys; sys.path.insert(0, __import__('os').path.dirname(__file__)); from parts import *; from far import *; from people import PEOPLE; from functools import partial as p
MODS = [('g_window', g_window, 1), ('g_window2', g_window, 7), ('g_door', g_door, 2), ('g_open', p(g_door, closed=False), 3), ('g_niche', g_niche, 4), ('g_arcade', g_arcade, 5),
 ('u_timber', p(u_timber, kind=('l', 'r')), 11), ('u_timberx', p(u_timber, kind=('x', 'x')), 12), ('u_timberk', p(u_timber, kind=('d', 'd')), 13), ('u_twin', u_twin, 14), ('u_plaster', u_plaster, 15), ('u_plaster1', p(u_plaster, sh=-1), 16), ('u_stone', u_stone, 17), ('u_oriel', u_oriel, 18),
 ('r_eave', r_eave, 21), ('r_eave_s', p(r_eave, mat='slate'), 22), ('r_dormer', p(r_eave, dormer=True), 23), ('r_dormer_s', p(r_eave, mat='slate', dormer=True), 24), ('r_gable', r_gable, 25), ('r_gable_s', p(r_gable, mat='slate', H=5.4), 26), ('r_gable8', p(r_gable, W=8.0, H=7.4), 27), ('r_crow', r_crow, 28),
 ('chimney', chimney, 31), ('quoin', quoin, 32), ('balustrade', balustrade, 33), ('urn', urn, 34), ('lamp', lamp, 35), ('banner', banner, 36), ('cart', cart, 37), ('crates', crates, 38), ('bench', bench, 39), ('stairs', stairs, 40), ('saint', saint, 41), ('g_plain', g_plain, 6), ('g_plaindoor', p(g_plain, door=True), 8), ('r_end', r_end, 29), ('r_broken', r_broken, 30), ('r_broken_s', p(r_broken, mat='slate'), 19), ('footing', footing, 42), ('pedestal', pedestal, 43), ('tent', tent, 44), ('firepit', firepit, 45)]
FAR = [('house0', p(house), 51), ('house1', p(house, w=5.5, d=9, floors=4, H=7.2, mat='slate'), 52), ('house2', p(house, w=8, d=7.5, floors=3, H=7.6, dorm=2), 53), ('house3', p(house, w=6, d=7, floors=2, H=6.2, mat='roof', timber=False), 54), ('house4', p(house, w=7, d=12, floors=3, H=7, mat='slate', timber=False, dorm=3), 55), ('house5', p(house, w=5, d=7, floors=4, H=6.8, jet=.45), 56),
 ('cathedral', cathedral, 61), ('tower0', tower, 62), ('tower1', p(tower, r=2.4, h=26, cone=13, mat='roof'), 63), ('tower2', p(tower, r=3.4, h=24, cone=10, square=True), 64), ('terrace', terrace, 65), ('stair4', stair4, 91), ('pine0', p(pine, seed=1), 97), ('pine1', p(pine, seed=2, H=19), 98), ('pine2', p(pine, seed=3, H=11), 99), ('glacier', glacier, 92), ('span', span, 93), ('bridgepier', bridgepier, 95), ('sheath0', p(icewall, seed=4, h=11, w=4.4), 94), ('sheath1', p(icewall, seed=5, h=8, w=4.4), 96), ('seawall', p(terrace, w=4, top=False), 65), ('viaduct', viaduct, 66), ('rock0', p(rockface, seed=1), 67), ('rock1', p(rockface, seed=2), 68), ('rock2', p(rockface, seed=3, w=40, h=26, amp=6), 69),
 ('ice0', p(icewall, seed=1), 71), ('ice1', p(icewall, seed=2), 72), ('ice2', p(icewall, seed=3), 73), ('icicle0', p(icicle, seed=1), 74), ('icicle1', p(icicle, seed=2, L=22, R=3.4), 75), ('icicle2', p(icicle, seed=3, L=7, R=1.1), 76), ('drift0', p(drift, seed=1), 77), ('drift1', p(drift, seed=2), 78), ('heap', rubbleheap, 79), ('snowroof', snowroof, 81), ('floor', floor_, 82), ('icecol0', p(icecol, seed=1), 86), ('icecol1', p(icecol, seed=2), 87), ('icecol2', p(icecol, seed=3), 88), ('shards', shards, 89), ('vault', vault, 83), ('bed', bed, 84), ('river', river, 85), ('person', person, 80)]
REACH = dict(glacier=14, span=5, icecol0=4, icecol1=4, icecol2=4, vault=40, bed=20, river=1, cathedral=9, terrace=5, viaduct=7, rock0=8, rock1=8, rock2=8, ice0=4, ice1=4, ice2=4)
if __name__ == '__main__':
    import time; t = time.time(); K = Pack(); only = sys.argv[2:]
    for n, f, sd in MODS:
        if only and n not in only: continue
        K.add(n, finish(f, n, sd, ground=-.01 if n[0] in 'g' or n in ('balustrade', 'urn', 'lamp', 'cart', 'crates', 'bench', 'saint', 'tent', 'firepit', 'pedestal') else None))
    for n, f, sd in FAR:
        if only and n not in only: continue
        K.add(n, finish(f, n, sd, lods=(0, 1, 2) if n[:5] in ('house', 'pine0', 'pine1', 'pine2') else (0, 1), reach=REACH.get(n, 4 if n[:5] in ('house', 'tower') else 2.4), ground=-.01 if n in ('heap', 'person', 'drift0', 'drift1') else None, rays=48))
    for n, f, sd in PEOPLE:
        if only and n not in only: continue
        K.add(n, finish(f, n, sd, reach=.5))
    K.save(sys.argv[1]); print(round(time.time() - t), 's')
