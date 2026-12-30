"""Uso: python tools/atualizar-pokedex.py caminho/para/pokeidle-pokedex-AAAA-MM-DD.csv"""
import csv
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
species, dex = {}, {}
with Path(sys.argv[1]).open(encoding="utf-8-sig", newline="") as source:
    for r in csv.DictReader(source):
        name = r["especie"]
        if name not in species:
            dex[name] = int(r["dex"])
            species[name] = {
                "name": name,
                "types": [t for t in (r["tipo1"], r["tipo2"]) if t],
                **{stat: int(r[stat]) for stat in ("hp", "atk", "def", "spatk", "spdef", "spd")},
                "huntLevel": int(r["nivel_hunt"] or 0),
                "capture": r["como_captura"],
                "npcPrice": int(r["preco_npc"] or 0),
                "pvpRange": int(r["alcance_pvp_casas"]),
                "pvpStyle": r["alcance_pvp"],
                "pvpPassive": r["passiva_pvp"],
                "balls": {ball: {
                    "percent": float(r[f"chance_{ball}_ball_pct"]),
                    "defeats": int(r[f"derrotas_{ball}_ball"] or 0) or None,
                    "shinyOneIn": int(r[f"shiny_1_em_{ball}_ball"] or 0) or None
                } for ball in ("poke", "great", "super", "ultra", "beast") if r[f"chance_{ball}_ball_pct"]},
                "moves": []
            }
        if dex[name] != int(r["dex"]):
            raise ValueError(f"Número de Pokédex inconsistente para {name}")
        if r["golpe"]:
            species[name]["moves"].append({
                "name": r["golpe"], "type": r["tipo_golpe"], "category": r["categoria"],
                "power": float(r["poder"]), "cooldown": float(r["cooldown_s"]),
                "learnLevel": int(r["nivel_aprende"] or 0)
            })

if not dex or len(dex) != len(set(dex.values())):
    raise ValueError("Pokédex vazia ou com números repetidos")

def export(filename, variable, data):
    content = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    (root / filename).write_text(f"window.{variable} = {content};\n", encoding="utf-8")

export("pokeidle-data.js", "POKEIDLE_POKEMON", [species[n] for n in sorted(species)])
export("pokedex-order.js", "POKEIDLE_DEX_ORDER", dex)
print(len(dex), "espécies,", sum(len(p["moves"]) for p in species.values()), "golpes")
