import logrosGooglePlay from './google-play.json';
import insignias from './insignias.json';
import inventario from './inventario.json';
import steam from './steam.json';
import lol from './lol.json';
import ajedrez from './ajedrez.json';
import videos from './videos.json';
import tiktok from './tiktok.json';
import repos from './repos.json';
import listas from './listas.json';
import actividad from './actividad.json';
import { experience, education, profile } from './trayectoria';

export interface Ficha {
  titulo: string;
  detalle?: string;
  imagen?: string;
  url?: string;
  reproductor?: string;
  progreso?: number;
}
interface Coleccion {
  titulo: string;
  elementos: Ficha[];
}
export interface Perfil {
  id: string;
  nombre: string;
  usuario: string;
  categoria: string;
  resumen: string;
  url: string;
  imagen?: string;
  portada?: string;
  cifras?: string[];
  colecciones?: Coleccion[];
  embed?: string;
}
const lista = (titulo: string, elementos: Ficha[]): Coleccion => ({
  titulo,
  elementos,
});
const categorias = [
  'Legendary',
  'Epic Hero',
  'Battle',
  'Support',
  'Exclusive',
  'Artix Entertainment',
  'HeroMart',
  'Hidden',
].filter((c) => insignias.some((i) => i.grupo === c));
export const perfiles: Perfil[] = [
  {
    id: 'google-play',
    nombre: 'Google Play Games',
    usuario: 'KillerBiss',
    categoria: 'Juegos',
    resumen: 'Mis logros, rachas y estadísticas de juego en Android.',
    url: 'https://play.google.com/profile/KillerBiss',
    imagen: '/media/google-play/killerbiss.png',
    cifras: ['Nivel 21', '385 trofeos', '1 seguidor', '1 seguido'],
    colecciones: [
      lista('Logros', logrosGooglePlay),
      lista('Rachas de la captura', [
        { titulo: 'Racha al tomar la captura', detalle: '0 días' },
        { titulo: 'Racha más larga', detalle: '13 días' },
      ]),
      lista('Estadísticas de la captura', [
        { titulo: 'Food Hunt: Pixel Puzzle', detalle: 'Rompecabezas · 100 %', progreso: 100, imagen: '/media/google-play/food-hunt.png', url: 'https://play.google.com/store/apps/details?id=com.vigafun.funfinity.foodhunt' },
      ]),
    ],
  },
  {
    id: 'aqw',
    nombre: 'AdventureQuest Worlds',
    usuario: 'Marcoss13',
    categoria: 'Juegos',
    resumen:
      'Mi personaje en Lore, su equipo y las recompensas que fui juntando.',
    url: 'https://account.aq.com/CharPage?id=marcoss13',
    portada: '/media/marcoss13.png',
    cifras: ['Nivel 100', 'Legion Revenant', '179 insignias'],
    colecciones: [
      lista(
        'Equipo',
        [
          ['Título', 'Dwarfhold Defender'],
          ['Gremio', 'Amigos Para Ultras'],
          ['Arma', 'Empowered Higure'],
          ['Armadura', 'Legion Wedding Outfit'],
          ['Casco', 'Winter Assassin Hair'],
          ['Capa', 'Enchanted Cape of Awe'],
          ['Mascota', 'Polly Roger'],
          ['Facción', 'Good'],
        ].map(([titulo, detalle]) => ({ titulo, detalle })),
      ),
      ...categorias.map((c) =>
        lista(
          c,
          insignias.filter((i) => i.grupo === c),
        ),
      ),
      lista(
        'Inventario',
        inventario.map((x) => ({ titulo: x.titulo, detalle: x.grupo })),
      ),
    ],
  },
  {
    id: 'steam',
    nombre: 'Steam',
    usuario: 'KillerBiss',
    categoria: 'Juegos',
    resumen: 'Mi colección de insignias y los juegos de mi actividad reciente.',
    url: 'https://steamcommunity.com/id/KillerBiss',
    imagen: steam.avatar,
    cifras: [steam.insignias.length + ' insignias', 'Desde 2013'],
    colecciones: [
      lista('Juegos recientes', steam.juegos),
      lista('Insignias', steam.insignias),
    ],
  },
  {
    id: 'league-of-legends',
    nombre: 'League of Legends',
    usuario: 'KillerBiss #2013',
    categoria: 'Juegos',
    resumen: 'Mis clasificatorias en LAS, campeón por campeón.',
    url: 'https://op.gg/summoners/las/KillerBiss-2013',
    imagen: lol.avatar,
    cifras: ['Master · 20 LP', '381 victorias', '358 derrotas'],
    colecciones: [lista('Últimas partidas', lol.partidas)],
  },
  {
    id: 'lichess',
    nombre: 'Lichess',
    usuario: 'Marcoss13',
    categoria: 'Juegos',
    resumen: 'Mi rincón para resolver problemas de táctica.',
    url: 'https://lichess.org/@/Marcoss13',
    cifras: ['2332 problemas', '1465 en táctica'],
    colecciones: [
      lista('Actividad', [
        { titulo: 'Puzzle Racer', detalle: '2 carreras · Mejor puntuación 2' },
        { titulo: 'Partidas', detalle: '0 partidas registradas' },
      ]),
    ],
  },
  {
    id: 'chess',
    nombre: 'Chess.com',
    usuario: 'bartoligerman497',
    categoria: 'Juegos',
    resumen: 'Mi archivo de partidas. Abrí un encuentro para leer sus jugadas.',
    url: 'https://www.chess.com/member/bartoligerman497',
    imagen: ajedrez.avatar,
    cifras: [ajedrez.partidas.length + ' partidas'],
    colecciones: [
      lista('Ritmos', ajedrez.ritmos),
      lista(
        'Partidas',
        ajedrez.partidas.map((p) => ({
          ...p,
          titulo:
            new Date(p.fecha * 1000).toLocaleDateString('es-AR', {
              timeZone: 'UTC',
            }) +
            ' · ' +
            p.titulo,
        })),
      ),
    ],
  },
  {
    id: 'youtube',
    nombre: 'YouTube',
    usuario: '@germanbartoli497',
    categoria: 'Videos y música',
    resumen: 'Partidas, tutoriales y momentos con amigos en mi canal.',
    url: 'https://www.youtube.com/@germanbartoli497',
    portada: 'https://i.ytimg.com/vi/' + videos[0].id + '/hqdefault.jpg',
    cifras: [videos.length + ' videos'],
    colecciones: [
      lista(
        'Videos',
        videos.map((v) => ({
          titulo: v.titulo,
          imagen: 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg',
          reproductor: 'https://www.youtube-nocookie.com/embed/' + v.id,
          url: 'https://www.youtube.com/watch?v=' + v.id,
        })),
      ),
    ],
  },
  {
    id: 'tiktok',
    nombre: 'TikTok',
    usuario: '@germanbartoli497',
    categoria: 'Videos y música',
    resumen: 'Los clips que comparto en TikTok.',
    url: 'https://www.tiktok.com/@germanbartoli497',
    portada: '/media/tiktok.jpg',
    colecciones: [
      lista(
        'Clips',
        tiktok.map((v) => ({
          titulo: v.titulo,
          imagen: '/media/tiktok.jpg',
          reproductor: 'https://www.tiktok.com/player/v1/' + v.id,
          url: 'https://www.tiktok.com/@germanbartoli497/video/' + v.id,
        })),
      ),
    ],
  },
  {
    id: 'spotify',
    nombre: 'Spotify',
    usuario: 'Germán Bartoli',
    categoria: 'Videos y música',
    resumen: 'La playlist que pongo cuando abro el editor.',
    url: 'https://open.spotify.com/user/n3uka3y540ej51v4l2wkhxgzn',
    embed: 'https://open.spotify.com/embed/playlist/5zy0EhRvYm0LafUibvCxOo',
  },
  {
    id: 'youtube-music',
    nombre: 'YouTube Music',
    usuario: '@germanbartoli497',
    categoria: 'Videos y música',
    resumen: 'Mi perfil de música en YouTube.',
    url: 'https://music.youtube.com/@germanbartoli497',
    colecciones: [
      lista(
        'Listas públicas',
        listas.map((p) => ({
          titulo: p.title,
          reproductor:
            'https://www.youtube-nocookie.com/embed/videoseries?list=' + p.id,
          url: 'https://music.youtube.com/playlist?list=' + p.id,
        })),
      ),
    ],
  },
  {
    id: 'github',
    nombre: 'GitHub',
    usuario: 'GermanBartoli',
    categoria: 'Desarrollo',
    resumen: 'Mis repositorios públicos y los proyectos en los que trabajo.',
    url: profile.github,
    colecciones: [lista('Repositorios', repos)],
  },
  {
    id: 'linkedin',
    nombre: 'LinkedIn',
    usuario: 'Germán Bartoli',
    categoria: 'Desarrollo',
    resumen: 'Mi experiencia como desarrollador de software.',
    url: profile.linkedin,
    colecciones: [
      lista(
        'Experiencia',
        experience.map((v) => ({
          titulo: v.title,
          detalle: v.date + ' · ' + v.role + ' — ' + v.text,
          url: v.url,
        })),
      ),
    ],
  },
  {
    id: 'wakatime',
    nombre: 'WakaTime',
    usuario: 'GermanBartoli',
    categoria: 'Desarrollo',
    resumen: 'El tiempo que paso programando, por lenguaje y entorno.',
    url: profile.wakatime,
    colecciones: actividad.map((g) =>
      lista(
        g.label,
        g.items.map((i) => ({
          titulo: i.name,
          detalle: i.percent + ' % · ' + Math.round(i.seconds / 3600) + ' h',
        })),
      ),
    ),
  },
  {
    id: 'platzi',
    nombre: 'Platzi',
    usuario: 'germanbartoli',
    categoria: 'Desarrollo',
    resumen: 'Mi formación en desarrollo e inglés.',
    url: profile.platzi,
    colecciones: [
      lista(
        'Formación',
        education
          .filter((x) => x.place.includes('Platzi'))
          .map((x) => ({ titulo: x.title, detalle: x.place + ' · ' + x.date })),
      ),
    ],
  },
  {
    id: 'instagram',
    nombre: 'Instagram',
    usuario: '@germanbartoli497',
    categoria: 'Redes',
    resumen: 'Mi perfil y las fotos que comparto en Instagram.',
    url: 'https://www.instagram.com/germanbartoli497/',
    embed: 'https://www.instagram.com/germanbartoli497/embed/',
  },
  {
    id: 'x',
    nombre: 'X / Twitter',
    usuario: '@germanbartoli49',
    categoria: 'Redes',
    resumen: 'Mi cuenta personal en X.',
    url: 'https://x.com/germanbartoli49',
  },
  {
    id: 'discord',
    nombre: 'Discord',
    usuario: 'killerbiss',
    imagen:
      'https://cdn.discordapp.com/avatars/356865762104705024/a_965755692b736d68200e51a483aa35d8.png',
    categoria: 'Redes',
    resumen: 'En Discord me encontrás como German.',
    url: 'https://discord.com/users/' + profile.discordId,
  },
];
export const grupos = [...new Set(perfiles.map((p) => p.categoria))];
