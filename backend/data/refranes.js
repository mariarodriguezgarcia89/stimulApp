// Banco de refranes del juego «Acaba el refrán».
// Cada línea: principio | final correcto | final falso | final falso
// Al añadir: un solo final posible (en Avanzado se escribe), nada ofensivo, y finales
// falsos que no sean otra versión real del mismo refrán. Se cargan con `npm run db:refranes`
const TEXTO = `
A caballo regalado, | no se le mira el diente | se le mira el precio | se le mira la edad
Más vale tarde, | que nunca | que pronto | que siempre
En casa de herrero, | cuchillo de palo | cuchillo de oro | cuchillo de hierro
No hay mal que por bien, | no venga | se vaya | venga solo
Ojos que no ven, | corazón que no siente | corazón que siente | alma que no duerme
Dime con quién andas, | y te diré quién eres | y te diré qué comes | y te diré adónde vas
A buen hambre, | no hay mal pan | no hay mal vino | no hay buena mesa
El que mucho abarca, | poco aprieta | mucho aprieta | todo lo pierde
Agua que no has de beber, | déjala correr | guárdala bien | no la toques
Camarón que se duerme, | se lo lleva la corriente | se lo lleva el viento | pierde el camino
A quien madruga, | Dios le ayuda | el sol le saluda | nadie le escucha
No por mucho madrugar | amanece más temprano | se descansa mejor | se llega más lejos
Más vale pájaro en mano | que ciento volando | que dos en la jaula | que nido en el árbol
Perro ladrador, | poco mordedor | muy trabajador | buen cazador
Cría cuervos | y te sacarán los ojos | y te llenarán el nido | y te cantarán al alba
En boca cerrada | no entran moscas | no caben penas | no hay mentiras
Quien mal anda, | mal acaba | mal descansa | tarde llega
A mal tiempo, | buena cara | buen paraguas | buena lumbre
De tal palo, | tal astilla | tal hoguera | tal madera
Cuando el río suena, | agua lleva | lluvia espera | peces trae
Quien tiene boca | se equivoca | todo lo prueba | bien se explica
Al pan, pan | y al vino, vino | y al agua, jarro | y al queso, miel
Donde fueres, | haz lo que vieres | lleva lo que tuvieres | come lo que pudieres
Más sabe el diablo por viejo | que por diablo | que por listo | que por malo
Quien ríe el último | ríe mejor | ríe solo | llora primero
A lo hecho, | pecho | techo | provecho
No dejes para mañana | lo que puedas hacer hoy | lo que hiciste ayer | lo que otro te mandó
Aunque la mona se vista de seda, | mona se queda | guapa se queda | nadie la mira
Quien a buen árbol se arrima, | buena sombra le cobija | mejor fruta recoge | del sol se olvida
Al mal paso, | darle prisa | darle tiempo | ponerle freno
Ande yo caliente | y ríase la gente | y venga la nieve | y sople el viento
Dios los cría | y ellos se juntan | y ellos se pierden | y el tiempo los cambia
El hábito | no hace al monje | no quita el frío | no tapa al fraile
En abril, | aguas mil | flores mil | calor febril
Hasta el cuarenta de mayo | no te quites el sayo | no siembres el campo | no salgas al prado
Genio y figura | hasta la sepultura | hasta la cintura | hasta la locura
Haz bien | y no mires a quién | y pide después | y cuéntalo también
La avaricia | rompe el saco | llena el saco | vacía el plato
Las apariencias | engañan | enamoran | no importan
Lo barato | sale caro | dura mucho | gusta a todos
Lo prometido | es deuda | es regalo | se olvida
Más vale prevenir | que curar | que correr | que sufrir
Más vale maña | que fuerza | que prisa | que suerte
Mucho ruido | y pocas nueces | y pocas luces | y mucha gente
Nadie es profeta | en su tierra | en su casa | en domingo
No es oro | todo lo que reluce | todo lo que pesa | todo lo que se guarda
No hay dos | sin tres | sin uno | sin cuatro
Nunca es tarde | si la dicha es buena | si la noche es larga | si el camino es corto
Obras son amores | y no buenas razones | y no ricos señores | y no bellas canciones
Piensa mal | y acertarás | y descansarás | y te perderás
Poderoso caballero | es don Dinero | es don Trabajo | es el herrero
Por la boca | muere el pez | entra el sol | sale la sed
Quien calla, | otorga | aprende | descansa
Quien canta, | su mal espanta | la mesa levanta | a todos encanta
Quien espera, | desespera | prospera | persevera
Quien siembra vientos, | recoge tempestades | recoge manzanas | espera bonanzas
Quien tuvo, | retuvo | perdió | gastó
Sarna con gusto | no pica | no cura | no crece
Tanto va el cántaro a la fuente | que al final se rompe | que al final se llena | que aprende el camino
Una golondrina | no hace verano | no hace nido | no trae lluvia
Zapatero, | a tus zapatos | a tus clavos | a tu tienda
A falta de pan, | buenas son tortas | buenas son sopas | bueno es el vino
A otro perro | con ese hueso | con esa cuerda | con ese palo
A palabras necias, | oídos sordos | ojos abiertos | bocas cerradas
A río revuelto, | ganancia de pescadores | descanso de molineros | peligro de barqueros
Quien algo quiere, | algo le cuesta | algo le falta | algo le sobra
Cada oveja | con su pareja | con su pastor | con su cencerro
Cada maestrillo | tiene su librillo | tiene su castillo | tiene su anillo
Cuando las barbas de tu vecino veas pelar, | pon las tuyas a remojar | ponte tú a trabajar | ve al barbero a hablar
Cuando una puerta se cierra, | otra se abre | otra se cierra | la casa se enfría
Del dicho al hecho | hay mucho trecho | hay poco trecho | va un buen consejo
Afortunado en el juego, | desgraciado en amores | generoso en amigos | descuidado en labores
Divide | y vencerás | y sumarás | y perderás
El buen paño | en el arca se vende | en la feria se luce | con agua se lava
El comer y el rascar, | todo es empezar | todo es descansar | no se han de contar
El mejor escribano | echa un borrón | pierde la pluma | escribe despacio
El ojo del amo | engorda al caballo | asusta al criado | vigila el establo
El perro del hortelano, | que ni come ni deja comer | que ladra y no deja dormir | que guarda la huerta sin querer
El que avisa | no es traidor | no es amigo | gana tiempo
El que la sigue | la consigue | la persigue | se cansa
El que no llora | no mama | no ríe | no duerme
El saber | no ocupa lugar | no cuesta nada | no tiene final
El tiempo | todo lo cura | todo lo rompe | todo lo gasta
En todas partes | cuecen habas | crecen flores | hay campanas
En martes, | ni te cases ni te embarques | ni trabajes ni descanses | ni compres ni regales
Entre col y col, | lechuga | tomate | caracol
Éramos pocos | y parió la abuela | y vino la suegra | y llegó la vecina
Gato escaldado | del agua fría huye | junto al fuego duerme | del perro se esconde
Hablando del rey de Roma, | por la puerta asoma | nadie se lo toma | viene con paloma
Hecha la ley, | hecha la trampa | hecha la paz | hecho el juicio
Hoy por ti, | mañana por mí | mañana también | ayer por mí
Ir por lana | y volver trasquilado | y volver abrigado | y traer algodón
Juntos, | pero no revueltos | pero no contentos | pero no despiertos
La cara | es el espejo del alma | es la puerta de casa | es el retrato del padre
La curiosidad | mató al gato | despertó al perro | abrió la puerta
La esperanza | es lo último que se pierde | es lo primero que se olvida | es lo mejor que se regala
La excepción | confirma la regla | rompe la regla | cambia la ley
La paciencia | es la madre de la ciencia | es la hija de la prudencia | es la hermana de la inocencia
La unión | hace la fuerza | hace la fiesta | quita la pena
La ocasión | la pintan calva | la pintan rubia | la pintan fea
Las cosas claras | y el chocolate espeso | y el café con leche | y el agua fresca
Las paredes | oyen | hablan | duermen
Lo cortés | no quita lo valiente | no quita el hambre | no gana amigos
Lo que no mata, | engorda | adelgaza | se olvida
Los trapos sucios | se lavan en casa | se tienden al sol | se guardan en el arca
Mal de muchos, | consuelo de tontos | remedio de pocos | alegría de nadie
Manos frías, | corazón caliente | pies calientes | bolsillo vacío
Más vale solo | que mal acompañado | que bien acompañado | que mal alimentado
Más vale malo conocido | que bueno por conocer | que malo por conocer | que bueno olvidado
Una imagen | vale más que mil palabras | dura más que mil años | dice menos que un libro
Matar dos pájaros | de un tiro | de un susto | con una red
Mente sana | en cuerpo sano | en casa limpia | en buena cama
Muerto el perro, | se acabó la rabia | se acabó la guardia | se alegró el gato
Nadie escarmienta | en cabeza ajena | en su propia casa | en día de fiesta
Ni son todos los que están, | ni están todos los que son | ni vienen todos los que van | ni caben todos los que hay
No es tan fiero el león | como lo pintan | como ruge | como el tigre
No hay peor sordo | que el que no quiere oír | que el que mucho grita | que el que está dormido
No hay rosas | sin espinas | sin jardín | sin primavera
No se ganó Zamora | en una hora | en un día | sin demora
No todo el monte | es orégano | es tomillo | tiene pinos
No vendas la piel del oso | antes de cazarlo | después de cazarlo | en pleno verano
Nunca llueve | a gusto de todos | en pleno verano | cuando hace falta
Ojo por ojo, | diente por diente | mano por mano | oreja por oreja
Pagar justos | por pecadores | por traidores | por señores
Para gustos, | los colores | los sabores | las canciones
Pan para hoy | y hambre para mañana | y vino para mañana | y queso para siempre
Por el interés | te quiero, Andrés | te llamo, Inés | me caso en un mes
Quien fue a Sevilla | perdió su silla | compró mantilla | cruzó la villa
Quien guarda, | halla | gasta | calla
Quien mucho habla, | mucho yerra | mucho gana | pronto calla
Quien no arriesga, | no gana | no pierde | no llora
Quien parte y reparte | se lleva la mejor parte | se queda sin su parte | hace de todo un arte
Quien paga, | manda | descansa | olvida
Quien roba a un ladrón | tiene cien años de perdón | tiene cien años de prisión | tiene cien monedas de oro
Quien te ha visto | y quien te ve | y te saluda | y te olvida
Renovarse | o morir | o dormir | o partir
Rectificar | es de sabios | es de valientes | es de cobardes
Roma no paga | a traidores | a soldados | a vencidos
Santa Rita, Rita, | lo que se da no se quita | lo que se rompe se tira | lo que se pierde se grita
Si te he visto, | no me acuerdo | bien me acuerdo | no lo siento
Sobre gustos | no hay nada escrito | hay mucho escrito | hay que votar
Todos los caminos | llevan a Roma | llevan a casa | tienen posada
Tropezar dos veces | con la misma piedra | con la misma rama | con el mismo pie
Unos nacen con estrella | y otros estrellados | y otros apagados | y otros con luna
Unos por otros | y la casa sin barrer | y la mesa sin poner | y la cama sin hacer
Vísteme despacio, | que tengo prisa | que tengo sueño | que hace frío
Vive | y deja vivir | y deja dormir | y deja salir
Año de nieves, | año de bienes | año de fiebres | año de peces
Agua pasada | no mueve molino | no quita la sed | no moja la ropa
A perro flaco, | todo son pulgas | todo son huesos | todo son fiestas
Al enemigo que huye, | puente de plata | camino de piedra | escudo de hierro
Amor con amor | se paga | se olvida | se compra
Arrieros somos | y en el camino nos encontraremos | y en la posada descansaremos | y con las mulas nos perderemos
Bien está | lo que bien acaba | lo que mal empieza | lo que pronto llega
Buey suelto | bien se lame | mal trabaja | pronto vuelve
Cada mochuelo | a su olivo | a su cueva | a su ventana
Cada uno en su casa | y Dios en la de todos | y el perro en la puerta | y el gato en la cocina
Casa con dos puertas, | mala es de guardar | buena es de airear | fácil es de encontrar
Cuando el gato no está, | los ratones bailan | los ratones duermen | el perro descansa
De noche, todos los gatos | son pardos | son negros | son ligeros
Dame pan | y llámame tonto | y dime que es tarde | y ponme un plato
Dios aprieta, | pero no ahoga | pero no avisa | y luego descansa
Dios da pan | a quien no tiene dientes | a quien no tiene mesa | a quien lo pide dos veces
Donde hay patrón, | no manda marinero | no falta dinero | no entra extranjero
Donde hubo fuego, | cenizas quedan | ahora hace frío | nace la hierba
Donde las dan, | las toman | las venden | las guardan
Donde menos se piensa, | salta la liebre | duerme la zorra | canta el gallo
Donde caben dos, | caben tres | sobra uno | no caben más
El casado | casa quiere | poco duerme | mucho come
El cliente | siempre tiene razón | siempre tiene prisa | nunca tiene cambio
El fin | justifica los medios | olvida los medios | no tiene remedio
El hombre propone | y Dios dispone | y el vecino se opone | y el tiempo descompone
El mundo | es un pañuelo | es un sombrero | es un espejo
El que no corre, | vuela | tropieza | descansa
El roce | hace el cariño | hace la herida | gasta la tela
En la variedad | está el gusto | está el lío | está el precio
En el término medio | está la virtud | está la prisa | está el peligro
En la mesa y en el juego | se conoce al caballero | se pierde mucho dinero | se hace amigo al forastero
Es peor | el remedio que la enfermedad | el viaje que la llegada | la cena que la comida
Gallina vieja | hace buen caldo | pone más huevos | duerme temprano
La caridad bien entendida | empieza por uno mismo | empieza por la cocina | termina por la noche
La mentira | tiene las patas cortas | tiene las orejas largas | tiene los ojos grandes
La procesión | va por dentro | va por fuera | va despacio
Quien tiene un amigo | tiene un tesoro | tiene un vecino | tiene un secreto
La vida da | muchas vueltas | muchas flores | muchos frutos
Las desgracias | nunca vienen solas | siempre vienen tarde | nunca llaman dos veces
Las palabras | se las lleva el viento | se las traga el mar | se las queda el río
Lo bueno, si breve, | dos veces bueno | nunca es bueno | pronto se acaba
Lo mejor | es enemigo de lo bueno | es amigo de lo caro | es vecino de lo malo
Lo que mal empieza, | mal acaba | bien acaba | nunca acaba
Llegar y | besar el santo | abrir la puerta | pedir la cena
Los últimos | serán los primeros | apagan las velas | pagan la cuenta
Mañana | será otro día | será lo mismo | será domingo
Nadie da duros | a cuatro pesetas | a dos reales | sin una moneda
Nadar | y guardar la ropa | y perder la ropa | y secarse al sol
Ni tanto | ni tan calvo | ni tan rubio | ni tan guapo
No hay mejor desprecio | que no hacer aprecio | que pagar el precio | que hablar en seco
No hay enemigo | pequeño | sin armas | sincero
No hay miel | sin hiel | sin pan | sin queso
No hay atajo | sin trabajo | sin cuesta | sin mapa
No está el horno | para bollos | para panes | para sopas
No solo de pan | vive el hombre | se llena la mesa | se hace la cena
Oveja que bala, | bocado que pierde | pastor que la llama | lana que regala
Pueblo chico, | infierno grande | corazón grande | fiesta corta
Querer | es poder | es saber | es perder
Quien hace un cesto, | hace ciento | hace viento | gana tiempo
Quien quita la ocasión, | quita el peligro | quita la diversión | gana un amigo
Despacio | y buena letra | y buen calzado | y mucha siesta
Sin prisa, | pero sin pausa | pero con causa | pero con sueño
Tirar la piedra | y esconder la mano | y romper el cristal | y salir corriendo
Después de la tempestad | viene la calma | viene la nieve | sale la luna
Un clavo | saca otro clavo | sujeta un cuadro | rompe la tabla
Un grano no hace granero, | pero ayuda al compañero | pero alegra al panadero | pero cuesta su dinero
Ver la paja en el ojo ajeno | y no la viga en el propio | y no el polvo en la mesa | y no la aguja en el pajar
Más vale un toma | que dos te daré | que un te guardaré | que tres te pediré
A Dios rogando | y con el mazo dando | y con la mano esperando | y en la plaza cantando
A grandes males, | grandes remedios | pequeños consejos | largos paseos
A rey muerto, | rey puesto | reino triste | trono roto
Al freír | será el reír | será el sufrir | será el dormir
A quien Dios se la dé, | San Pedro se la bendiga | San Juan se la quite | el vecino se la pida
Barriga llena, | corazón contento | cabeza vacía | siesta segura
Bicho malo | nunca muere | siempre pica | nunca duerme
Cada cosa | a su tiempo | a su cajón | a su dueño
Con pan y vino | se anda el camino | se olvida el destino | se invita al vecino
De bien nacidos | es ser agradecidos | es ser divertidos | es ir bien vestidos
El movimiento | se demuestra andando | se aprende bailando | se cura descansando
Más se perdió | en Cuba | en Roma | en la feria
Contigo, | pan y cebolla | vino y queso | miel y aceitunas
Quien tiene padrino | se bautiza | se confiesa | se arruina
Del árbol caído, | todos hacen leña | nadie coge fruta | nacen las setas
Nunca segundas partes | fueron buenas | fueron malas | fueron largas
No hay mal que cien años dure, | ni cuerpo que lo resista | ni médico que lo cure | ni vecino que lo sufra
`;

const REFRANES = TEXTO.trim().split(/\r?\n/).map(linea => {
    const [primera_parte, opcion_correcta, opcion_uno, opcion_dos] = linea.split('|').map(t => t.trim());
    return { primera_parte, opcion_uno, opcion_dos, opcion_correcta };
});

module.exports = { REFRANES };
