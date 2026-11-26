// Devolve o utilizador sem a hash da password nem a chave privada,
// que nunca devem sair do servidor.
exports.publicUser = (user) => {
    const data = typeof user.toObject === "function" ? user.toObject() : Object.assign({}, user);
    if (data.auth) {
        delete data.auth.password;
        delete data.auth.private_key;
    }
    return data;
};
