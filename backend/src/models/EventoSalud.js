const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('EVENTO_SALUD', {
  id_evento: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  id_usuario: { type: DataTypes.INTEGER, allowNull: false },
  tipo: { type: DataTypes.STRING(12), allowNull: false },
  titulo: { type: DataTypes.STRING(120), allowNull: false },
  fecha: { type: DataTypes.DATEONLY, allowNull: false },
  hora: { type: DataTypes.TIME, allowNull: false },
  lugar: { type: DataTypes.STRING(180) },
  aviso_minutos: { type: DataTypes.INTEGER, allowNull: false },
  estado: { type: DataTypes.STRING(12), allowNull: false, defaultValue: 'PENDIENTE' }
}, {
  indexes: [{ fields: ['id_usuario', 'fecha', 'hora'] }]
});
