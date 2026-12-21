// Migración inicial: crea todas las tablas tal como estaban en la versión 2.0.
// En una BD que ya tenía estas tablas no se ejecuta: se marca como hecha (ver README).
'use strict';

const OPCIONES = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';

const TABLAS = [
    `CREATE TABLE usuarios (
        id_usuario INT(11) NOT NULL AUTO_INCREMENT,
        nombre VARCHAR(255) DEFAULT NULL,
        apellidos VARCHAR(255) DEFAULT NULL,
        email VARCHAR(255) DEFAULT NULL,
        password_hash VARCHAR(255) DEFAULT NULL,
        fecha_nacimiento DATETIME DEFAULT NULL,
        foto_perfil VARCHAR(255) DEFAULT NULL,
        email_cuidador VARCHAR(255) DEFAULT NULL,
        nombre_cuidador VARCHAR(255) DEFAULT NULL,
        activo TINYINT(1) DEFAULT 1,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL,
        PRIMARY KEY (id_usuario),
        UNIQUE KEY email (email),
        KEY idx_email (email)
    ) ${OPCIONES}`,

    `CREATE TABLE juegos (
        id_juego INT(11) NOT NULL AUTO_INCREMENT,
        nombre VARCHAR(255) DEFAULT NULL,
        descripcion TEXT DEFAULT NULL,
        categoria_cognitiva VARCHAR(255) DEFAULT NULL,
        activo TINYINT(1) DEFAULT 1,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL,
        PRIMARY KEY (id_juego)
    ) ${OPCIONES}`,

    `CREATE TABLE refranes (
        id_refran INT(11) NOT NULL AUTO_INCREMENT,
        primera_parte VARCHAR(255) NOT NULL,
        opcion_uno VARCHAR(255) NOT NULL,
        opcion_dos VARCHAR(255) NOT NULL,
        opcion_correcta VARCHAR(255) NOT NULL,
        PRIMARY KEY (id_refran)
    ) ${OPCIONES}`,

    `CREATE TABLE intrusos (
        id_intruso INT(11) NOT NULL AUTO_INCREMENT,
        imagen_uno VARCHAR(255) NOT NULL,
        imagen_dos VARCHAR(255) NOT NULL,
        imagen_tres VARCHAR(255) NOT NULL,
        imagen_cuatro VARCHAR(255) NOT NULL,
        imagen_intrusa VARCHAR(255) NOT NULL,
        nivel VARCHAR(10) NOT NULL,
        explicacion VARCHAR(500) NOT NULL,
        PRIMARY KEY (id_intruso)
    ) ${OPCIONES}`,

    `CREATE TABLE tokens (
        id_tokens INT(11) NOT NULL AUTO_INCREMENT,
        usuario_id INT(11) DEFAULT NULL,
        token VARCHAR(255) DEFAULT NULL,
        expira_en DATETIME NOT NULL,
        usado TINYINT(1) DEFAULT 0,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL,
        PRIMARY KEY (id_tokens),
        UNIQUE KEY token (token),
        KEY usuario_id (usuario_id),
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id_usuario) ON DELETE CASCADE ON UPDATE CASCADE
    ) ${OPCIONES}`,

    `CREATE TABLE partidas (
        id_partida INT(11) NOT NULL AUTO_INCREMENT,
        usuario_id INT(11) DEFAULT NULL,
        juego_id INT(11) DEFAULT NULL,
        nivel ENUM('facil','dificil') NOT NULL,
        puntuacion INT(11) NOT NULL,
        duracion_segundos INT(11) NOT NULL,
        completada TINYINT(1) NOT NULL,
        fecha DATETIME NOT NULL,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL,
        PRIMARY KEY (id_partida),
        KEY juego_id (juego_id),
        KEY idx_usuario_juego_fecha (usuario_id, juego_id, fecha),
        KEY idx_usuario_id (usuario_id),
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id_usuario) ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY (juego_id) REFERENCES juegos (id_juego) ON DELETE CASCADE ON UPDATE CASCADE
    ) ${OPCIONES}`,

    `CREATE TABLE estadisticas_usuarios (
        id_estadisticas INT(11) NOT NULL AUTO_INCREMENT,
        usuario_id INT(11) NOT NULL,
        juego_id INT(11) NOT NULL,
        mejor_puntuacion INT(11) NOT NULL,
        total_partidas INT(11) NOT NULL,
        puntuacion_media DECIMAL(6,2) NOT NULL,
        ultima_partida DATETIME NOT NULL,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL,
        ultima_alerta DATETIME DEFAULT NULL,
        PRIMARY KEY (id_estadisticas),
        KEY usuario_id (usuario_id),
        KEY juego_id (juego_id),
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id_usuario) ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY (juego_id) REFERENCES juegos (id_juego) ON DELETE CASCADE ON UPDATE CASCADE
    ) ${OPCIONES}`,
];

module.exports = {
    async up(queryInterface) {
        // En orden: primero las tablas a las que apuntan las claves foráneas
        for (const sql of TABLAS) {
            await queryInterface.sequelize.query(sql);
        }
    },

    async down(queryInterface) {
        // Al revés: primero las tablas que dependen de otras
        for (const tabla of ['estadisticas_usuarios', 'partidas', 'tokens', 'intrusos', 'refranes', 'juegos', 'usuarios']) {
            await queryInterface.dropTable(tabla);
        }
    },
};
