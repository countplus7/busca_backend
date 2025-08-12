const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

const connectDB = async () => {
  try {
    // Iniciar o servidor MongoDB em memória
    mongoServer = await MongoMemoryServer.create({
      instance: {
        ip: '127.0.0.1' // Use localhost instead of 0.0.0.0
      }
    });
    const mongoUri = mongoServer.getUri();
    
    console.log(`MongoDB temporário criado em: ${mongoUri}`);
    
    // Conectar ao MongoDB em memória
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB conectado: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Erro ao conectar ao MongoDB: ${error.message}`);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
    console.log('MongoDB desconectado e servidor em memória parado');
  } catch (error) {
    console.error(`Erro ao desconectar do MongoDB: ${error.message}`);
  }
};

module.exports = { connectDB, disconnectDB }; 