/* Test «¿Qué necesitas hoy?» (diseño «Destape»). Sin servidor: no guarda ni envía respuestas. Textos en asistente-datos.js. */
function gncAsistente( raiz ) {
	const D = window.GNC_ASISTENTE, L = window.GNC_LINKS || {}, FOTOS = window.GNC_FOTOS || {}, CAT = window.GNC_CATALOGO || [], T = D.textos;
	const reservar = L.reservar || '#reservar', wa = L.whatsapp || '#whatsapp';
	const quieto = matchMedia( '(prefers-reduced-motion:reduce)' ).matches;
	let ruta = [], atajo = null, vuelta = null; /* ruta = respuestas dadas; atajo = null | '' (zonas) | índice de zona */

	const esc = s => String( s ).replace( /[&<>"]/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ c ] ) );
	const foto = n => FOTOS[ n ] || '';

	/* promociones del panel: se reconocen por el nombre */
	function promo( clave ) {
		const busca = { express: p => /express/i.test( p.titulo ), manipedi: p => /manicura y pedicura/i.test( p.titulo ), laser: p => /l[aá]ser/i.test( p.etiqueta + ' ' + p.titulo ) }[ clave ];
		const p = busca && ( window.GNC_PROMOS || [] ).find( busca );
		if ( ! p ) return null;
		const cifras = [ ...p.precio.matchAll( /(\d+(?:,\d+)?)\s*€/g ) ].map( m => m[ 1 ] );
		return { nombre: p.titulo, precio: cifras[ 0 ] ? cifras[ 0 ] + ' €' : p.precio, despues: /despu[eé]s/i.test( p.precio ) && cifras[ 1 ] ? cifras[ 1 ] + ' €' : '' };
	}

	const pregunta = () => { let id = 'inicio', clave = ''; for ( const r of ruta ) { clave = clave ? clave + '.' + r : r; id = D.sigue[ clave ] || null; } return id; };
	const total = () => ruta[ 0 ] === 'vello' ? 3 : ruta[ 0 ] === 'figura' ? 1 : 2;

	/* línea fina de progreso pegada arriba, con «Volver» debajo a la izquierda */
	function cabecera( hecho, texto, atras ) {
		return '<div class="t-linea" role="img" aria-label="' + texto + '"><span style="width:' + hecho + '%"></span></div>'
			+ '<div class="t-cab">' + ( atras ? '<button type="button" class="t-link" data-acc="atras">' + T.atras + '</button>' : '' ) + '</div>';
	}
	const titulo = ( a, b ) => '<h3 class="t-q" tabindex="-1">' + a + ' <em>' + b + '</em></h3>';
	const fila = ( cuerpo, extra ) => '<button type="button" class="t-op" ' + extra + '><span>' + cuerpo + '</span><i aria-hidden="true">→</i></button>';
	const enlace = ( nombre, precio, nota ) => '<li><a href="' + reservar + '"><span>' + esc( nombre ) + ( nota ? ' <small>' + nota + '</small>' : '' ) + '</span><b>' + esc( precio ) + '</b><i aria-hidden="true">→</i></a></li>';

	function verPregunta( id ) {
		const q = D.preguntas[ id ], n = ruta.length + 1;
		const info = ruta.length ? T.paso + ' ' + n + ' ' + T.de + ' ' + total() : T.paso + ' 1';
		return cabecera( ruta.length ? Math.round( n / ( total() + 1 ) * 100 ) : 22, info, ruta.length )
			+ '<div class="t-carta">' + titulo( q.texto[ 0 ], q.texto[ 1 ] )
			+ '<div class="t-filas" role="group" aria-label="' + q.texto.join( ' ' ) + '">'
			+ q.opciones.map( o => fila( o.texto, 'data-id="' + o.id + '" aria-pressed="' + ( vuelta === o.id ) + '"' ) ).join( '' )
			+ '</div></div>'
			+ ( ruta.length ? '' : '<p class="t-centro"><button type="button" class="t-link t-atajo" data-acc="atajo">' + T.atajo + '</button></p>' );
	}

	function verAtajo() {
		const zona = atajo === '' ? null : CAT[ atajo ];
		return cabecera( zona ? 80 : 50, T.paso + ' ' + ( zona ? 2 : 1 ) + ' ' + T.de + ' 2', true )
			+ '<div class="t-carta">' + ( zona ? titulo( 'Elige', 'y reserva' ) + '<ul class="t-lista" aria-label="' + esc( zona.nombre ) + '">'
				+ zona.servicios.map( s => enlace( s[ 0 ], s[ 1 ] ) ).join( '' ) + '</ul>'
				: titulo( '¿Qué tipo de servicio', 'buscas?' ) + '<div class="t-filas">' + CAT.map( ( c, i ) => fila( esc( c.nombre ), 'data-zona="' + i + '"' ) ).join( '' ) + '</div>' )
			+ '</div>';
	}

	function verResultado() {
		const x = D.resultados[ ruta.join( '.' ) ];
		if ( ! x ) { ruta = []; return verPregunta( 'inicio' ); }
		const p = x.promo ? promo( x.promo ) : null, cat = D.categorias[ x.cat ];
		const nombre = p ? p.nombre : x.nombre, precio = p ? p.precio : x.precio;
		const alt = ( x.alt || [] ).map( a => { if ( Array.isArray( a ) ) return { nombre: a[ 0 ], precio: a[ 1 ] }; const o = promo( a.promo ); return o ? { nombre: o.nombre, precio: o.precio, promo: true } : null; } )
			.filter( a => a && a.nombre !== nombre ).slice( 0, 2 );
		const numero = /^\d+ €$/.test( precio ) ? parseInt( precio, 10 ) : 0;
		const notas = [ x.bono, ...( x.extra || [] ), x.nota ].filter( Boolean );
		return cabecera( 100, 'Tu resultado', true )
			+ '<div class="t-res">'
			+ '<div class="t-destape">' + ( x.foto ? '<img src="' + foto( x.foto ) + '" alt="">' : '' ) + ( quieto ? '' : '<i class="t-capa" aria-hidden="true"></i>' ) + '</div>'
			+ ( p ? '<p class="t-sello">' + T.primera + '</p>' : '' )
			+ '<h3 class="t-nombre" tabindex="-1">' + esc( nombre ) + '</h3>'
			+ '<p class="t-precio"><b' + ( numero ? ' data-n="' + numero + '"' : '' ) + '>' + esc( precio ) + '</b>' + ( p && p.despues ? ' <span>' + T.despues + ', ' + p.despues + '</span>' : '' ) + '</p>'
			+ '<a class="t-reservar" href="' + reservar + '">' + T.reservar + '</a></div>'
			+ ( alt.length ? '<p class="t-tambien">' + T.tambien + '</p><ul class="t-alt">' + alt.map( a => enlace( a.nombre, a.precio, a.promo ? T.primera : '' ) ).join( '' ) + '</ul>' : '' )
			+ ( notas.length ? '<p class="t-nota">' + notas.join( '<br>' ) + '</p>' : '' )
			+ '<p class="t-enlaces"><a href="' + cat[ 1 ] + '">' + T.ver + ' ' + cat[ 0 ] + '</a><a href="' + wa + '">' + T.whatsapp + '</a><button type="button" data-acc="reinicio">' + T.reinicio + '</button></p>';
	}

	function contar() {
		const b = raiz.querySelector( '.t-precio b[data-n]' );
		if ( ! b || quieto ) return;
		const fin = +b.dataset.n, t0 = performance.now(), final = b.textContent;
		b.textContent = '0 €';
		const paso = t => { const k = Math.min( Math.max( ( t - t0 - 150 ) / 550, 0 ), 1 ); b.textContent = Math.round( fin * k ) + ' €'; if ( k < 1 ) requestAnimationFrame( paso ); };
		requestAnimationFrame( paso );
		setTimeout( () => { b.textContent = final; }, 900 ); /* por si el navegador frena la animación */
	}

	function pintar( enfocar ) {
		const id = pregunta(), res = atajo === null && ! id;
		raiz.innerHTML = atajo !== null ? verAtajo() : id ? verPregunta( id ) : verResultado();
		raiz.classList.toggle( 'en-resultado', res );
		( raiz.closest( '.flot-card' ) || raiz ).scrollTop = 0;
		if ( res ) contar();
		if ( enfocar ) { const h = raiz.querySelector( '[tabindex="-1"]' ); if ( h ) h.focus( { preventScroll: !! raiz.closest( '.flot-card' ) } ); }
	}

	raiz.addEventListener( 'click', e => {
		const op = e.target.closest( '.t-op' ), acc = e.target.closest( '[data-acc]' );
		if ( op ) {
			vuelta = null;
			if ( op.dataset.zona !== undefined ) atajo = +op.dataset.zona; else ruta.push( op.dataset.id );
		} else if ( acc ) {
			const a = acc.dataset.acc;
			if ( a === 'atajo' ) atajo = '';
			else if ( a === 'reinicio' ) { ruta = []; atajo = null; vuelta = null; }
			else if ( atajo !== null ) atajo = atajo === '' ? null : '';
			else vuelta = ruta.pop();
		} else return;
		pintar( true );
	} );
	pintar( false );
	raiz.classList.add( 'listo' );
}

/* Pop-up: el mismo test en pequeño. Se abre solo al empezar a bajar, una vez por visita; para volver está el botón fijo «¿Te ayudo a elegir?».
   Solo guarda, en la pestaña, que ya se ha cerrado o usado. */
(() => {
	const seccion = document.querySelector( '[data-asistente]' );
	if ( ! window.GNC_ASISTENTE || ! seccion ) return;
	gncAsistente( seccion );
	const T = window.GNC_ASISTENTE.textos;

	const caja = document.createElement( 'div' );
	caja.className = 'flot';
	caja.innerHTML = '<div class="flot-card" id="flot-card" role="dialog" aria-label="' + T.titulo + '" hidden>'
		+ '<button type="button" class="flot-x" aria-label="Cerrar">×</button><div class="test"></div>'
		+ '<button type="button" class="t-link flot-mirar">' + T.mirar + '</button></div>';
	document.body.prepend( caja ); /* al principio, para llegar pronto con el teclado */
	const card = caja.querySelector( '.flot-card' ), boton = document.querySelector( '.dock-ayuda' );
	gncAsistente( card.querySelector( '.test' ) );

	const leer = () => { try { return sessionStorage.getItem( 'gnc-card' ); } catch ( e ) { return null; } };
	const anotar = () => { try { sessionStorage.setItem( 'gnc-card', 'cerrada' ); } catch ( e ) {} };
	let decidida = false, enVista = false;
	const marcar = abierto => { if ( boton ) boton.setAttribute( 'aria-expanded', abierto ); };
	function abrir( foco ) {
		decidida = true; card.hidden = false; marcar( true );
		if ( foco ) card.querySelector( '.flot-x' ).focus();
	}
	function cerrar( foco ) {
		decidida = true; card.hidden = true; marcar( false ); anotar();
		if ( foco && boton ) boton.focus();
	}
	if ( boton ) {
		boton.setAttribute( 'aria-haspopup', 'dialog' ); boton.setAttribute( 'aria-controls', 'flot-card' ); marcar( false );
		/* abre y cierra el pop-up; si el test grande ya está en pantalla, el enlace lleva a él */
		boton.addEventListener( 'click', e => { if ( enVista ) return; e.preventDefault(); if ( card.hidden ) abrir( true ); else cerrar( false ); } );
	}
	card.querySelector( '.flot-x' ).addEventListener( 'click', () => cerrar( true ) );
	const mirar = card.querySelector( '.flot-mirar' );
	/* se ve en rosa y subrayado un instante antes de cerrar */
	mirar.addEventListener( 'click', () => { mirar.classList.add( 'si' ); setTimeout( () => { cerrar( true ); mirar.classList.remove( 'si' ); }, 450 ); } );
	/* al salir por un enlace del test queda como usado */
	card.addEventListener( 'click', e => { const a = e.target.closest( 'a' ); if ( ! a ) return; anotar(); if ( ! /^#(reservar|whatsapp)/.test( a.getAttribute( 'href' ) ) ) cerrar( false ); } );
	/* Escape cierra una sola ventana: si hay otra encima, primero esa */
	document.addEventListener( 'keydown', e => { if ( e.key === 'Escape' && ! card.hidden && ! document.querySelector( 'dialog[open], .glass.on, .lb.on, .overlay.open' ) ) cerrar( true ); } );

	/* se inclina al pasar el ratón, como las tarjetas de la web */
	if ( matchMedia( '(hover:hover) and (pointer:fine)' ).matches && ! matchMedia( '(prefers-reduced-motion:reduce)' ).matches ) {
		card.addEventListener( 'mousemove', e => { const r = card.getBoundingClientRect(), px = ( e.clientX - r.left ) / r.width - .5, py = ( e.clientY - r.top ) / r.height - .5; card.style.setProperty( '--ry', ( px * 12 ) + 'deg' ); card.style.setProperty( '--rx', ( -py * 12 ) + 'deg' ); } );
		card.addEventListener( 'mouseleave', () => { card.style.setProperty( '--rx', '0deg' ); card.style.setProperty( '--ry', '0deg' ); } );
	}
	/* quien va al test grande, o ya lo ha usado, no necesita el pop-up */
	document.querySelectorAll( 'a[href="#asistente"]' ).forEach( a => a.addEventListener( 'click', () => cerrar( false ) ) );
	seccion.addEventListener( 'click', () => cerrar( false ) );
	new IntersectionObserver( es => { enVista = es[ 0 ].isIntersecting; if ( enVista && ( ! card.hidden || decidida === false && scrollY > 4 ) ) cerrar( false ); }, { threshold: .15 } ).observe( seccion.closest( 'section' ) );

	/* en móvil no sale solo: se abre con «¿Te ayudo a elegir?» */
	if ( leer() || matchMedia( '(max-width:760px)' ).matches ) { decidida = true; return; }
	const alBajar = () => { if ( scrollY <= 4 ) return; removeEventListener( 'scroll', alBajar ); if ( ! decidida && ! enVista && location.hash !== '#asistente' ) abrir( false ); };
	addEventListener( 'scroll', alBajar, { passive: true } );
} )();
