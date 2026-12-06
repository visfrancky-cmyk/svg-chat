# Réinstaller les skills sur ton PC

Les skills installés dans la session cloud disparaissent avec elle. Pour les avoir en permanence sur ton PC, dans un terminal (Git requis) :

```bash
mkdir -p ~/.claude/skills ~/tmp-skills && cd ~/tmp-skills

# Vidéo 1 : 5 skills
git clone --depth 1 https://github.com/nutlope/hallmark
git clone --depth 1 https://github.com/DietrichGebert/ponytail
git clone --depth 1 https://github.com/pbakaus/impeccable
git clone --depth 1 https://github.com/mattpocock/skills mattpocock-skills
git clone --depth 1 https://github.com/cloudflare/security-audit-skill

cp -r hallmark/skills/hallmark ~/.claude/skills/
cp -r ponytail/skills/ponytail* ~/.claude/skills/
cp -r impeccable/.claude/skills/impeccable ~/.claude/skills/
cp -r security-audit-skill/skills/security-audit ~/.claude/skills/
for d in mattpocock-skills/skills/{productivity,engineering,misc}/*; do cp -r "$d" ~/.claude/skills/; done

# Vidéo 2 : les 3 premiers skills
git clone --depth 1 https://github.com/Melvynx/video-agent-skills
git clone --depth 1 https://github.com/lemomo-ai/lemo-opuscar
git clone --depth 1 https://github.com/Leonxlnx/earshot
pip install earshot

cp -r video-agent-skills/skills/* ~/.claude/skills/
cp -r lemo-opuscar/plugin/skills/lemo-opuscar ~/.claude/skills/
cp -r earshot/skills/earshot earshot/skills/real-sound ~/.claude/skills/
```
Relance Claude Code après la copie.

## Outils de la 2e vidéo (commentaire de l'auteur) — à installer sur le PC allumé
Liens :
- HyperFrames : https://github.com/heygen-com/hyperframes
- Three.js : https://github.com/mrdoob/three.js
- Excalidraw : https://github.com/excalidraw/excalidraw
- rembg (détourage d'image) : https://github.com/danielgatis/rembg
- Remotion (licence payante selon l'usage) : https://www.remotion.dev/docs/license/pricing
- MCP for Blender : https://github.com/ahujasid/mcp-for-blender

Commandes usuelles (à vérifier dans chaque README le jour de l'installation, je ne les ai pas testées) :
```bash
npm install three
npm install @excalidraw/excalidraw
pip install "rembg[cpu,cli]"
npm install remotion @remotion/cli
```
HyperFrames et MCP for Blender : suivre le README (Blender doit être installé pour le MCP).
