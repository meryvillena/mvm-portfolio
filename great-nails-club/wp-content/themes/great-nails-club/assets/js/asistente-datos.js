/* Textos del test «¿Qué vienes buscando hoy?». Aquí se cambian preguntas, resultados y precios normales.
   Las promociones se leen del bloque «Promociones» del panel; los enlaces de Reservar y WhatsApp salen de functions.php;
   la lista de «Ya sé lo que quiero» sale de inc/catalogo.php.
   Los resultados de «Cuidar mi rostro» son propuesta editorial de la demo. */
(() => {
	const cats = {
		unas: [ 'uñas', '/great-nails-club/unas/' ], rostro: [ 'rostro y mirada', '/great-nails-club/rostro-y-mirada/' ], cuerpo: [ 'cuerpo y bienestar', '/great-nails-club/cuerpo-y-bienestar/' ],
		cera: [ 'depilación con cera', '/great-nails-club/depilacion/' ], laser: [ 'depilación láser', '/great-nails-club/laser/' ]
	};
	/* [ nombre, precio ] para las alternativas */
	const op = ( id, texto, foto ) => ( { id, texto, foto } );
	const NOTA_LASER = 'Si ahora te depilas con cera, cuéntanoslo antes de empezar con el láser';
	const zonaLaser = ( nombre, precio, cera, extra ) => Object.assign( { nombre, precio, cat: 'laser', foto: 'piernas-banador-cielo', nota: NOTA_LASER, alt: cera ? [ cera ] : [] }, extra );
	const zonaCera = ( nombre, precio, laser, extra ) => Object.assign( { nombre, precio, cat: 'cera', foto: 'pierna-espejo-flor', alt: laser ? [ laser ] : [] }, extra );

	window.GNC_ASISTENTE = {
		textos: {
			titulo: '¿Qué vienes buscando hoy?', paso: 'Paso', de: 'de', atras: '← Volver', reinicio: 'Empezar de nuevo', atajo: 'Ya sé lo que quiero →',
			recomendamos: 'Te recomendamos', tambien: 'También te puede encajar', primera: 'Primera visita', despues: 'Después', reservar: 'Reservar →',
			ver: 'Ver más de', whatsapp: 'Consultar por WhatsApp', mirar: 'Solo estoy mirando'
		},
		/* pregunta: [ antes, palabra destacada ]; las opciones con foto salen como arcos, sin foto como píldoras */
		preguntas: {
			inicio: { texto: [ '¿Qué vienes', 'buscando hoy?' ], opciones: [
				op( 'unas', 'Hacerme las uñas', 'unas-lila-lima-mate' ), op( 'cara', 'Cuidar mi rostro', 'limpieza-facial-espuma' ), op( 'calma', 'Desconectar', 'eucalipto-lino' ),
				op( 'figura', 'Cuidar la figura', 'peine-madera-aceite' ), op( 'vello', 'Depilarme', 'piernas-banador-cielo' ) ] },
			unas: { texto: [ '¿Qué necesitas', 'para tus uñas?' ], opciones: [
				op( 'manos', 'Manos', 'manicura-roja-rostro' ), op( 'pies', 'Pies', 'pedicura-esmalte-verde' ), op( 'largo', 'Extensiones', 'unas-cromo-naranja' ), op( 'mantener', 'Relleno o mantenimiento', 'unas-almendra-lila-amarillo' ) ] },
			cara: { texto: [ '¿Qué te interesa', 'para el rostro?' ], opciones: [
				op( 'piel', 'Limpieza facial', 'limpieza-facial-espuma' ), op( 'rituales', 'Rituales y firmeza', 'mejilla-mano-luz' ), op( 'pestanas', 'Pestañas', 'pestanas-lifting-ojo' ),
				op( 'cejas', 'Cejas', 'cejas-peinado-cepillo' ), op( 'maquillaje', 'Maquillaje semipermanente', 'micropigmentacion-labios' ) ] },
			calma: { texto: [ '¿Cómo prefieres', 'desconectar?' ], opciones: [ op( 'masaje', 'Un masaje', 'eucalipto-lino' ), op( 'mirada', 'Descansar la mirada', 'ojo-reflejo-suave' ) ] },
			vello: { texto: [ '¿Láser o', 'cera?' ], opciones: [ op( 'laser', 'Láser', 'piernas-banador-cielo' ), op( 'cera', 'Cera', 'pierna-espejo-flor' ) ] },
			laser: { texto: [ '¿Qué', 'zona?' ], opciones: [
				op( 'mini', 'Zona mini (labio, nuca, manos…)' ), op( 'axilas', 'Axilas' ), op( 'ingles', 'Ingles' ), op( 'medias', 'Medias piernas' ), op( 'piernas', 'Pierna completa' ), op( 'espalda', 'Espalda' ), op( 'cuerpo', 'Cuerpo completo' ) ] },
			cera: { texto: [ '¿Qué', 'zona?' ], opciones: [
				op( 'cara', 'Cara completa' ), op( 'labio', 'Labio, barbilla u otra zona facial' ), op( 'axilas', 'Axilas' ), op( 'ingle', 'Ingle' ), op( 'inglecompleta', 'Ingle completa' ),
				op( 'media', 'Media pierna' ), op( 'pierna', 'Pierna completa' ), op( 'espalda', 'Espalda (hombre)' ), op( 'pecho', 'Pecho, abdomen o glúteos (hombre)' ) ] }
		},
		/* qué pregunta sigue a cada respuesta; si no está aquí, sale el resultado */
		sigue: { unas: 'unas', cara: 'cara', calma: 'calma', vello: 'vello', 'vello.laser': 'laser', 'vello.cera': 'cera' },
		categorias: cats,
		/* promo: clave de la promoción del panel que, si existe, encabeza o acompaña el resultado */
		resultados: {
			'unas.manos': { promo: 'express', nombre: 'Manicura semipermanente', precio: '17–28 €', cat: 'unas', foto: 'manicura-roja-rostro', extra: [ 'Manicura de hombre sin esmalte: 15 €' ],
				alt: [ { promo: 'manipedi' }, [ 'Manicura semipermanente', '17–28 €' ] ] },
			'unas.pies': { promo: 'manipedi', nombre: 'Pedicura spa semipermanente', precio: '38–44 €', cat: 'unas', foto: 'pedicura-esmalte-verde', extra: [ 'Pedicura de hombre sin esmalte: 34 €' ],
				alt: [ [ 'Pedicura spa semipermanente', '38–44 €' ] ] },
			'unas.largo': { nombre: 'Uñas acrílicas o de gel', precio: '45–55 €', cat: 'unas', foto: 'unas-cromo-naranja', alt: [ [ 'Polygel y softgel', '40–55 €' ] ] },
			'unas.mantener': { nombre: 'Rellenos y kapping', precio: '34 €', cat: 'unas', foto: 'unas-almendra-lila-amarillo', alt: [] },
			'cara.piel': { nombre: 'Higiene facial profunda', precio: '75 €', cat: 'rostro', foto: 'limpieza-facial-espuma', alt: [ [ 'Limpieza facial + radiofrecuencia', '110 €' ] ] },
			'cara.rituales': { nombre: 'Ritual Lifting Club', precio: '95 €', cat: 'rostro', foto: 'mejilla-mano-luz', alt: [ [ 'Ritual Renueva', '110 €' ], [ 'Dermapen', '75 €' ] ] },
			'cara.pestanas': { nombre: 'Lifting de pestañas + tinte', precio: '50 €', cat: 'rostro', foto: 'pestanas-lifting-ojo', alt: [ [ 'Extensiones de pestañas', '40 €' ] ] },
			'cara.cejas': { nombre: 'Laminado de cejas + tinte', precio: '44 €', cat: 'rostro', foto: 'cejas-peinado-cepillo', alt: [ [ 'Diseño de cejas', '20 €' ], [ 'Cejas con hilo o cera', '15 €' ] ] },
			'cara.maquillaje': { nombre: 'Microblading, eyeliner o labios', precio: '230 €', cat: 'rostro', foto: 'micropigmentacion-labios', alt: [] },
			'calma.masaje': { nombre: 'Masaje relajante, 45 minutos', precio: '55 €', cat: 'cuerpo', foto: 'eucalipto-lino', alt: [ [ 'Masaje de 30 minutos', '40 €' ], [ 'Masaje de 60 minutos', '70 €' ] ] },
			'calma.mirada': { nombre: 'Presoterapia ocular', precio: '40 €', cat: 'rostro', foto: 'ojo-reflejo-suave', alt: [] },
			figura: { nombre: 'Maderoterapia', precio: '50 €', cat: 'cuerpo', foto: 'peine-madera-aceite', bono: 'Bono de 10 sesiones: 400 €', alt: [] },

			'vello.laser.mini': zonaLaser( 'Zona mini láser', '14 €', [ 'Labio y barbilla con cera', '8–11 €' ] ),
			'vello.laser.axilas': zonaLaser( 'Axilas con láser', '20 €', [ 'Axilas con cera', '11 €' ], { bono: 'Pack de 5 sesiones: 85 €' } ),
			'vello.laser.ingles': zonaLaser( 'Ingles con láser', '20–28 €', [ 'Ingle con cera', '17 €' ] ),
			'vello.laser.medias': zonaLaser( 'Medias piernas con láser', '31 €', [ 'Media pierna con cera', '17 €' ] ),
			'vello.laser.piernas': zonaLaser( 'Pierna completa con láser', '50 €', [ 'Pierna completa con cera', '28 €' ] ),
			'vello.laser.espalda': zonaLaser( 'Espalda completa con láser', '50 €', [ 'Espalda con cera, hombre', '28 €' ] ),
			'vello.laser.cuerpo': zonaLaser( 'Láser de cuerpo completo', '105 €', null, { promo: 'laser', bono: 'Bono de 5 sesiones para mujer: 470 €', extra: [ 'Hombre: 140 €', 'Primera visita para hombre: 90 €' ] } ),

			'vello.cera.cara': zonaCera( 'Cara completa con cera', '34 €', null ),
			'vello.cera.labio': zonaCera( 'Labio, barbilla u otra zona facial', '8–11 €', [ 'Zona mini láser', '14 €' ] ),
			'vello.cera.axilas': zonaCera( 'Axilas con cera', '11 €', [ 'Axilas con láser', '20 €' ] ),
			'vello.cera.ingle': zonaCera( 'Ingle con cera', '17 €', [ 'Ingles con láser', '20–28 €' ] ),
			'vello.cera.inglecompleta': zonaCera( 'Ingle completa con cera', '28 €', [ 'Ingles con láser', '20–28 €' ] ),
			'vello.cera.media': zonaCera( 'Media pierna con cera', '17 €', [ 'Medias piernas con láser', '31 €' ], { extra: [ 'Hombre: 23 €' ] } ),
			'vello.cera.pierna': zonaCera( 'Pierna completa con cera', '28 €', [ 'Pierna completa con láser', '50 €' ], { extra: [ 'Hombre: 34 €' ] } ),
			'vello.cera.espalda': zonaCera( 'Espalda con cera, hombre', '28 €', [ 'Espalda completa con láser', '50 €' ] ),
			'vello.cera.pecho': zonaCera( 'Pecho, abdomen o glúteos con cera (hombre)', '17 €', null )
		}
	};
})();
