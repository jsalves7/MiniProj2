// Configuração do back-end. Os valores sensíveis vêm de variáveis de ambiente
// (ver .env.example); os valores por omissão servem para correr localmente.
module.exports = {
    mongodb: {
        // MONGODB_URI: ligação ao MongoDB (por omissão, a base "test" local)
        uri: process.env.MONGODB_URI || "mongodb://localhost:27017/test",
        collections: {
            animal: 'animals',
            question: 'questions',
            quiz: 'quizzes',
            user: 'users',
            user_levels: "user_levels",
            sponsor: 'sponsors',
            expert: 'experts'
        }
    },
    auth: {
        // Validade do token (segundos) e emissor. Cada utilizador assina com a sua chave privada.
        expiration_time: 15000,
        issuer: "FCA"
    },
    sanitize: {
        alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzŠŒŽšœžŸ¥µÀÁÂÃÄÅÆÇÈÉÊËẼÌÍÎÏĨÐÑÒÓÔÕÖØÙÚÛÜÝßàáâãäåæçèéêëẽìíîïĩðñòóôõöøùúûüýÿ\\ ",
        numerical: "0123456789"
    },
    email: {
        // SMTP_SERVICE, SMTP_USER e SMTP_PASS: conta usada para enviar emails
        service: process.env.SMTP_SERVICE || "Gmail",
        auth: {
            user: process.env.SMTP_USER || "",
            pass: process.env.SMTP_PASS || ""
        }
    }
}
