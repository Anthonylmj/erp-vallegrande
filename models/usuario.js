const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('Usuario', {
    idUsuario: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nombre: {
      type: DataTypes.STRING,
      allowNull: false,
      trim: true
    },
    username: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      trim: true,
      validate: {
        len: [3, 255],
        isAlphanumeric: true
      }
    },
    rol: {
      type: DataTypes.ENUM('employee', 'admin'),
      defaultValue: 'employee',
      allowNull: false
    },
    contrasenaHash: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        len: [20, 255]  // bcrypt hashes are typically 60 chars
      }
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false
    },
    fotoPerfil: {
      type: DataTypes.STRING(2048),
      allowNull: true,
      defaultValue: null,
      comment: 'Path to user profile picture'
    }
  }, {
    tableName: 'Usuario',
    timestamps: false
  });
};
