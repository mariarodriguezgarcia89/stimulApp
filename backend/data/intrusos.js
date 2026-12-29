// Banco de rondas del juego «Encuentra el intruso».
// Dibujos de OpenMoji (CC BY-SA 4.0), en frontend/public/intrusos/dibujos/<clave>.svg
//
// DIBUJOS: clave: 'nombre con artículo'. El nombre lo lee el lector de pantalla y sale en la explicación
const DIBUJOS = {
    // Comida y bebida
    manzana: 'la manzana', platano: 'el plátano', uvas: 'las uvas', naranja: 'la naranja', fresa: 'la fresa',
    pera: 'la pera', cerezas: 'las cerezas', limon: 'el limón', sandia: 'la sandía', zanahoria: 'la zanahoria',
    brocoli: 'el brócoli', berenjena: 'la berenjena', cebolla: 'la cebolla', ajo: 'el ajo', pimiento: 'el pimiento',
    patata: 'la patata', lechuga: 'la lechuga', pepino: 'el pepino', tomate: 'el tomate', pan: 'el pan',
    queso: 'el queso', huevo: 'el huevo', tarta: 'la tarta', galleta: 'la galleta', helado: 'el helado',
    chocolate: 'el chocolate', croissant: 'el cruasán', pizza: 'la pizza', cafe: 'el café', zumo: 'el zumo',
    vino: 'el vino', te: 'el té',
    // Animales
    vaca: 'la vaca', cerdo: 'el cerdo', oveja: 'la oveja', caballo: 'el caballo', cabra: 'la cabra',
    gallina: 'la gallina', gallo: 'el gallo', pato: 'el pato', pavo: 'el pavo', conejo: 'el conejo',
    perro: 'el perro', gato: 'el gato', leon: 'el león', tigre: 'el tigre', elefante: 'el elefante',
    jirafa: 'la jirafa', cebra: 'la cebra', mono: 'el mono', lobo: 'el lobo', oso: 'el oso', raton: 'el ratón',
    ardilla: 'la ardilla', erizo: 'el erizo', pez: 'el pez', delfin: 'el delfín', ballena: 'la ballena',
    foca: 'la foca', tiburon: 'el tiburón', pulpo: 'el pulpo', cangrejo: 'el cangrejo', gamba: 'la gamba',
    langosta: 'la langosta', aguila: 'el águila', loro: 'el loro', paloma: 'la paloma', pinguino: 'el pingüino',
    abeja: 'la abeja', mariposa: 'la mariposa', hormiga: 'la hormiga', mosca: 'la mosca', mosquito: 'el mosquito',
    arana: 'la araña',
    // Transportes
    coche: 'el coche', autobus: 'el autobús', camion: 'el camión', moto: 'la moto', bicicleta: 'la bicicleta',
    tren: 'el tren', tranvia: 'el tranvía', locomotora: 'la locomotora', tractor: 'el tractor', avion: 'el avión',
    helicoptero: 'el helicóptero', cohete: 'el cohete', barco: 'el barco', canoa: 'la canoa', lancha: 'la lancha',
    patinete: 'el patinete', monopatin: 'el monopatín',
    // Ropa y complementos
    camiseta: 'la camiseta', pantalones: 'los pantalones', abrigo: 'el abrigo', calcetines: 'los calcetines',
    guantes: 'los guantes', bufanda: 'la bufanda', zapato: 'el zapato', botas: 'la bota',
    zapatillas: 'la zapatilla', tacon: 'el zapato de tacón', sandalia: 'la sandalia', sombrero: 'el sombrero',
    gorra: 'la gorra', corona: 'la corona', gafas: 'las gafas', anillo: 'el anillo', reloj: 'el reloj',
    bolso: 'el bolso', mochila: 'la mochila', maleta: 'la maleta', paraguas: 'el paraguas',
    // Casa y herramientas
    silla: 'la silla', sofa: 'el sofá', cama: 'la cama', puerta: 'la puerta', banera: 'la bañera',
    ducha: 'la ducha', television: 'la televisión', radio: 'la radio', ordenador: 'el ordenador', movil: 'el móvil',
    telefono: 'el teléfono', bombilla: 'la bombilla', linterna: 'la linterna', vela: 'la vela', escoba: 'la escoba',
    cubo: 'el cubo', esponja: 'la esponja', jabon: 'el jabón', cepillo: 'el cepillo de dientes', llave: 'la llave',
    cuchara: 'la cuchara', cuchillo: 'el cuchillo', plato: 'el plato', martillo: 'el martillo', sierra: 'la sierra',
    destornillador: 'el destornillador', llaveinglesa: 'la llave inglesa', escalera: 'la escalera',
    tijeras: 'las tijeras', aguja: 'la aguja', hilo: 'el hilo', lana: 'la lana',
    // Escribir y leer
    lapiz: 'el lápiz', boligrafo: 'el bolígrafo', pincel: 'el pincel', cera: 'la cera de colores', libro: 'el libro',
    periodico: 'el periódico', carta: 'la carta',
    // Música, deporte y juegos
    violin: 'el violín', guitarra: 'la guitarra', banjo: 'el banjo', trompeta: 'la trompeta', saxofon: 'el saxofón',
    flauta: 'la flauta', tambor: 'el tambor', piano: 'el piano', acordeon: 'el acordeón', futbol: 'el balón de fútbol',
    baloncesto: 'el balón de baloncesto', voleibol: 'el balón de voleibol', tenis: 'la pelota de tenis',
    rugby: 'el balón de rugby', pingpong: 'la pala de ping-pong', dado: 'el dado', puzle: 'la pieza de puzle',
    cometa: 'la cometa',
    // Naturaleza, lugares y cuerpo
    sol: 'el sol', luna: 'la luna', estrella: 'la estrella', nube: 'la nube', lluvia: 'la lluvia', rayo: 'el rayo',
    gota: 'la gota de agua', fuego: 'el fuego', arbol: 'el árbol', pino: 'el pino', palmera: 'la palmera',
    rosa: 'la rosa', girasol: 'el girasol', tulipan: 'el tulipán', casa: 'la casa', iglesia: 'la iglesia',
    castillo: 'el castillo', hospital: 'el hospital', escuela: 'la escuela', tienda: 'la tienda de campaña',
    termometro: 'el termómetro', tirita: 'la tirita', pastilla: 'la pastilla', ojo: 'el ojo', oreja: 'la oreja',
    nariz: 'la nariz', boca: 'la boca', mano: 'la mano'
};

// Cada línea: tres del grupo | intruso | qué le pasa al intruso | qué tienen en común los demás
// Tiene que haber un solo intruso posible: antes de añadir, comprueba que ningún otro pueda serlo
const RONDAS_TEXTO = {
    // Normal: el intruso no tiene nada que ver con el grupo
    facil: `
manzana platano uvas | martillo | es una herramienta | son frutas
naranja fresa pera | zapato | es calzado | son frutas
cerezas limon sandia | autobus | es un vehículo | son frutas
zanahoria brocoli berenjena | sombrero | es para la cabeza | son verduras
cebolla ajo pimiento | violin | es un instrumento | son de la huerta
pan queso huevo | bicicleta | es un vehículo | son alimentos
tarta galleta helado | llave | abre puertas | son dulces
cafe te vino | tijeras | sirven para cortar | son bebidas
vaca cerdo oveja | silla | es un mueble | son animales
caballo cabra gallina | paraguas | es para la lluvia | son animales
leon elefante jirafa | telefono | es para llamar | son animales
perro gato conejo | camion | es un vehículo | son animales
pez delfin pulpo | rosa | es una flor | son animales del mar
ballena tiburon foca | tomate | es un alimento | son animales del mar
aguila loro paloma | cama | es un mueble | son aves
abeja mariposa hormiga | futbol | es para jugar | son insectos
coche autobus camion | pinguino | es un animal | son vehículos
avion helicoptero barco | tomate | es un alimento | son medios de transporte
moto tren tractor | tulipan | es una flor | son vehículos
camiseta pantalones abrigo | pizza | es una comida | son ropa
calcetines guantes bufanda | elefante | es un animal | son ropa
zapato botas zapatillas | guitarra | es un instrumento | son calzado
sombrero gorra corona | pez | es un animal | se ponen en la cabeza
martillo sierra destornillador | platano | es una fruta | son herramientas
silla sofa cama | mono | es un animal | son muebles
television radio ordenador | zanahoria | es una verdura | son aparatos eléctricos
escoba cubo esponja | leon | es un animal | sirven para limpiar
cuchara cuchillo plato | coche | es un vehículo | son de la cocina
lapiz boligrafo pincel | vaca | es un animal | sirven para escribir o pintar
libro periodico carta | helado | es un dulce | son de papel
guitarra piano trompeta | huevo | es un alimento | son instrumentos
violin tambor acordeon | camiseta | es ropa | son instrumentos
futbol baloncesto tenis | tarta | es un dulce | son para hacer deporte
dado puzle cometa | banera | es para bañarse | son para jugar
sol luna estrella | pantalones | son ropa | están en el cielo
nube lluvia rayo | queso | es un alimento | tienen que ver con el tiempo
arbol pino palmera | reloj | da la hora | son árboles
rosa girasol tulipan | destornillador | es una herramienta | son flores
casa iglesia castillo | mariposa | es un animal | son edificios
termometro tirita pastilla | gallo | es un animal | sirven para cuidar la salud
ojo oreja mano | escalera | sirve para subir | son partes del cuerpo`,

    // Avanzado: los cuatro se parecen y hay que fijarse en un detalle
    dificil: `
violin guitarra banjo | trompeta | se toca soplando | tienen cuerdas
trompeta saxofon flauta | tambor | se toca a golpes | se tocan soplando
coche camion autobus | barco | va por el agua | van por tierra
avion helicoptero cohete | tren | va por tierra | van por el aire
barco canoa lancha | avion | va por el aire | van por el agua
tren tranvia locomotora | camion | va por la carretera | van sobre raíles
bicicleta patinete monopatin | moto | tiene motor | no tienen motor
vaca oveja cabra | leon | es un animal salvaje | son animales de granja
leon tigre lobo | jirafa | come plantas | comen carne
cebra jirafa elefante | tigre | come carne | comen plantas
aguila loro paloma | pinguino | no puede volar | vuelan
abeja mariposa mosca | arana | tiene ocho patas | son insectos y tienen seis
abeja mosquito mariposa | hormiga | camina | vuelan
gallina pato pavo | conejo | tiene pelo | tienen plumas
cangrejo gamba langosta | pez | tiene escamas | tienen caparazón
perro gato caballo | gallo | tiene dos patas | tienen cuatro patas
raton ardilla erizo | oso | es muy grande | son pequeños
fresa cerezas manzana | platano | es amarillo | son de color rojo
zanahoria patata cebolla | berenjena | crece en una planta, al aire | crecen bajo tierra
lechuga pepino brocoli | zanahoria | es naranja | son de color verde
tarta galleta chocolate | queso | es salado | son dulces
pan croissant pizza | helado | se hace en frío | se hacen en el horno
zumo cafe te | vino | tiene alcohol | no tienen alcohol
guantes bufanda abrigo | sandalia | es para el calor | son para el frío
tacon zapatillas botas | guantes | se ponen en las manos | se ponen en los pies
anillo guantes reloj | gafas | se ponen en la cara | se ponen en la mano o la muñeca
bolso mochila maleta | paraguas | no sirve para guardar cosas | sirven para llevar cosas dentro
silla sofa cama | puerta | no es un mueble | son muebles
television ordenador movil | radio | no tiene pantalla | tienen pantalla
bombilla linterna vela | gafas | ayudan a ver, pero no alumbran | dan luz
jabon cepillo ducha | escoba | es para limpiar el suelo | son para el aseo personal
martillo sierra destornillador | aguja | es para coser | son herramientas de taller
hilo aguja lana | llaveinglesa | es de taller | son para coser o tejer
lapiz boligrafo cera | tijeras | sirven para cortar | sirven para escribir o pintar
futbol baloncesto voleibol | rugby | es alargado | son redondos
futbol baloncesto voleibol | pingpong | es una pala | son balones
rosa girasol tulipan | pino | es un árbol | son flores
sol luna estrella | nube | está hecha de agua | son astros
lluvia gota nube | fuego | quema | son agua
casa hospital escuela | tienda | se puede llevar de viaje | son edificios
ojo nariz boca | mano | está en el brazo | están en la cara
libro periodico carta | radio | se escucha | se leen`
};

const ruta = clave => `/intrusos/dibujos/${clave}.svg`;
const mayuscula = texto => texto[0].toUpperCase() + texto.slice(1);
const sonVarios = nombre => /^l[oa]s /.test(nombre);

const RONDAS = Object.entries(RONDAS_TEXTO).flatMap(([nivel, texto]) =>
    texto.trim().split(/\r?\n/).map(linea => {
        const [grupo, intruso, detalle, comun] = linea.split('|').map(t => t.trim());
        const [uno, dos, tres] = grupo.split(/\s+/);
        const nombre = DIBUJOS[intruso];
        return {
            imagen_uno: ruta(uno),
            imagen_dos: ruta(dos),
            imagen_tres: ruta(tres),
            imagen_cuatro: ruta(intruso),
            imagen_intrusa: ruta(intruso),
            nivel,
            explicacion: `${mayuscula(nombre)} ${sonVarios(nombre) ? 'son' : 'es'} el intruso: ${detalle}. Los demás ${comun}.`
        };
    })
);

// Nombre de un dibujo a partir de su ruta: '/intrusos/dibujos/perro.svg' → 'Perro'
function nombreDibujo(imagen) {
    const clave = imagen.match(/\/([a-z]+)\.svg$/)?.[1];
    return DIBUJOS[clave] ? mayuscula(DIBUJOS[clave].replace(/^(el|la|los|las) /, '')) : null;
}

module.exports = { DIBUJOS, RONDAS, nombreDibujo };
