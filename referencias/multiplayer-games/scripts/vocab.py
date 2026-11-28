# -*- coding: utf-8 -*-
"""Normalização do vocabulário de gêneros e vibes para PT-BR consistente.
Usado por render.py. Ao adicionar jogos novos, basta escrever o termo em
inglês ou português — o mapa abaixo converte. Termos desconhecidos são
apenas capitalizados; adicione-os aqui quando aparecerem com frequência."""
import unicodedata, re

def _k(s):
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii","ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()

VIBE = {}
def _v(canon, *alts):
    VIBE[_k(canon)] = canon
    for a in alts: VIBE[_k(a)] = canon

_v("Chill","chill","relaxing","relaxante","tranquilo","laid back","chill adjacent but silly","chill adjacent but tense","low stakes")
_v("Cozy","cozy","wholesome","aconchegante","cozy survival","sandbox cozy","comfy","cozy fantasy")
_v("Humor","funny","humor","engracado","silly","comedy","comedia","dark comedy","dark silly","quirky","bobo","party viral","goofy","absurdo","humor fisico")
_v("Caótico","chaotic","caotico","chaotic fun","bagunca","mayhem","frenetic","frenetico")
_v("Competitivo","competitive","competitivo","competitive casual","versus","pvp")
_v("Família","family","familia","family friendly","kids","criancas","all ages")
_v("Terror","horror","terror","spooky","spooky fun","80s horror","campy","assustador","creepy")
_v("Tenso","tense","tenso","stressful","high pressure","suspense")
_v("Social","social","social deduction","conversa","deducao social")
_v("Colorido","colorful","colorido","vibrant","vibrante","bright")
_v("Retrô","retro","retro","nostalgic","nostalgico","pixel art","classic","classico","arcade","1930s cartoon style","rubber hose","8 bit")
_v("Atmosférico","atmospheric","atmosferico","cinematic","cinematico","storybook","moody","imersivo","immersive")
_v("Estratégia","strategy","estrategia","tactical","tatico","thinky","cerebral")
_v("Fofo","cute","fofo","charming","charmoso","whimsical","adorable","kawaii")
_v("Energético","energetic","energetico","fast paced","rapido","intenso")
_v("Criativo","creative","criativo","sandbox","building","construcao")
_v("Casual","casual","easy to learn","acessivel","pick up and play")
_v("Ação","action","acao")
_v("Fantasia","fantasy","fantasia","magical","magico","medieval")
_v("Exploração","exploration","exploracao","exploration heavy","discovery","open world")
_v("Party","party","party ish","festa")
_v("Sci-fi","sci fi","scifi","ficcao cientifica","espaco","space","futurista")
_v("Faroeste","western","faroeste","cowboy")
_v("Desafiador","difficult","dificil","hardcore","challenging","desafiador","punishing")
_v("Road trip","road trip","roadtrip","viagem")
_v("Esporte","sports vibe","esportivo")
_v("Épico","epic","epico","grandioso","cinematic epic")
_v("Colaborativo","teamwork","trabalho em equipe","colaborativo","collaborative","cooperation","comunicacao","communication")
_v("Sombrio","dark","sombrio","grim","gritty","macabro","dark themes")
_v("Estiloso","stylish","estiloso","slick","estilo")
_v("Narrativo","story rich","story driven","narrativo","historia","lore")
_v("Aventura","adventurous","aventureiro")
_v("Irreverente","irreverent","irreverente","edgy","adulto","nsfw","naughty")
_v("Nostálgico","nostalgia","nostalgico")
_v("Musical","musical","music vibe","musica")
_v("Estratégico","thinky vibe","estrategico","estrategia")
_v("Energético","intense","frantic","frenetic","fast")
_v("Terror cooperativo","friendslop")
_v("Humor","fun","satirical","satirico","divertido")
_v("Chill","serene","sereno","peaceful","zen")
_v("Emocionante","emotional","emocionante","touching","comovente")
_v("Irreverente","picante","18","adulto","spicy")
_v("Casual","iniciante","beginner friendly","simples","simple")
_v("Fantasia","dark fantasy","fairy tale","conto de fadas")

GENRE = {}
def _g(canon, *alts):
    GENRE[_k(canon)] = canon
    for a in alts: GENRE[_k(a)] = canon

_g("Aventura","adventure","aventura","action adventure")
_g("Ação","action","acao","hack and slash","brawler")
_g("Puzzle","puzzle","puzzles","quebra cabeca","puzzle platformer")
_g("Plataforma","platformer","plataforma","platform","2d platformer","3d platformer")
_g("Shooter","shooter","tiro","third person shooter","twin stick shooter","rail shooter","looter shooter")
_g("FPS","fps","first person shooter")
_g("RPG","rpg","role playing","jrpg","crpg","action rpg","rpg tatico","tactical rpg")
_g("Roguelite","roguelite","roguelike","rogue lite","rogue like")
_g("Survival","survival","sobrevivencia","survival crafting","crafting","underwater")
_g("Simulação","simulation","simulacao","sim","management","gestao")
_g("Life sim","life sim","life simulation","cozy mmo","farming sim")
_g("Corrida","racing","corrida","kart","kart racer")
_g("Esporte","sports","esporte","esportes","soccer","futebol","golf","mini golf","mini golfe","minigolf")
_g("Luta","fighting","luta","fighter","wrestling")
_g("Ritmo","rhythm","ritmo","music","musica","dance","danca")
_g("Party","party","party game","festa")
_g("Tabuleiro","board game","tabuleiro","boardgame","digital board game")
_g("Minigames","minigames","mini games","minigame collection")
_g("Trivia","trivia","quiz","perguntas")
_g("Cartas","card","cartas","card game","deckbuilder","deck building")
_g("Estratégia","strategy","estrategia","tactics","tatica","rts","turn based")
_g("Terror","horror","terror","survival horror")
_g("Terror-comédia","horror comedy","terror comedia","comedy horror")
_g("Narrativo","narrative","narrativa","story","story rich","visual novel","interactive fiction","interactive drama")
_g("Sandbox","sandbox","caixa de areia")
_g("MMO","mmo","mmorpg","massively multiplayer")
_g("Beat 'em up","beat em up","beat 'em up","beatemup","brawler")
_g("Dungeon crawler","dungeon crawler","masmorra","dungeon")
_g("Stealth","stealth","furtivo","infiltracao")
_g("Física","physics","fisica","physics based","ragdoll")
_g("Cozinha","cooking","cozinha","culinary","restaurant","restaurante")
_g("Social deduction","social deduction","deducao social","hidden role")
_g("Arena","arena","arena brawler","battle arena")
_g("Coop","coop","co op","cooperative","cooperativo")
_g("Exploração","exploration","exploracao","walking sim","walking simulator")
_g("Farming","farming","fazenda","agricultura")
_g("Desenho","drawing","desenho","art","paint")
_g("Faroeste","western","faroeste")
_g("Casual","casual")
_g("Retrô","retro","retro","arcade","classico")
_g("Experimental","experimental","art game","toy","brinquedo")
_g("Metroidvania","metroidvania")
_g("Fotografia","photography","fotografia","photo")
_g("Motion control","motion control","motion controls","movimento","sensor de movimento")
_g("Sci-fi","sci fi","scifi","ficcao cientifica")
_g("Comédia","comedy","comedia")
_g("Terror cooperativo","friendslop","horror coop","terror coop")
_g("Bluff","bluff","blefe","deception","engano")
_g("Ritmo","dancing","just dance")

# termos que são "vibe", não gênero — se aparecerem em genre[], vão para vibe[]
GENRE_IS_VIBE = {_k(x) for x in [
 "colorful","colorido","charming","cute","fofo","funny","engracado","silly","chaotic","caotico",
 "chill","cozy","wholesome","competitive","competitivo","family friendly","familia","nostalgic",
 "quirky","dark comedy","atmospheric","tense","social","classic","pixel art","relaxing"]}

def norm_terms(genres, vibes):
    g_out, v_out = [], []
    def push(lst, val):
        if val and val not in lst: lst.append(val)
    for raw in (genres or []):
        k = _k(raw)
        if not k: continue
        if k in GENRE_IS_VIBE:
            push(v_out, VIBE.get(k) or raw.strip().capitalize()); continue
        push(g_out, GENRE.get(k) or raw.strip()[:1].upper()+raw.strip()[1:])
    for raw in (vibes or []):
        k = _k(raw)
        if not k: continue
        push(v_out, VIBE.get(k) or raw.strip()[:1].upper()+raw.strip()[1:])
    return g_out[:4], v_out[:4]
