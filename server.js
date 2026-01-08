const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const Product = require('./models/Product');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads')); // Hacer pública la carpeta de fotos

// Configuración de almacenamiento de imágenes
const storage = multer.diskStorage({
    destination: 'uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// CONEXIÓN A DB (Asegúrate de tener MongoDB instalado o una URL de Atlas)
mongoose.connect('mongodb://localhost:27017/inventario_db')
    .then(() => console.log("Conectado a la Base de Datos"))
    .catch(err => console.error("Error de conexión", err));

// RUTAS CRUD
// 1. Crear producto con imagen
app.post('/api/productos', upload.single('imagen'), async (req, res) => {
    try {
        const nuevoProducto = new Product({
            ...req.body,
            imagenUrl: req.file ? `/uploads/${req.file.filename}` : null
        });
        await nuevoProducto.save();
        res.status(201).json(nuevoProducto);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// 2. Leer todos los productos (Para el Inventario y Dashboard)
app.get('/api/productos', async (req, res) => {
    const productos = await Product.find();
    res.json(productos);
});

const User = require('./models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Registro de Usuario
app.post('/api/auth/register', async (req, res) => {
    const { nombre, correo, password, rol } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const nuevoUsuario = new User({ nombre, correo, password: hashedPassword, rol });
    await nuevoUsuario.save();
    res.json({ message: "Usuario creado" });
});

// Login en backend/server.js
app.post('/api/auth/login', async (req, res) => {
    const { correo, password } = req.body;

    try {
        //  Buscar al usuario por correo
        const usuario = await User.findOne({ correo });
        if (!usuario) {
            return res.status(400).json({ error: "El correo electrónico no está registrado" });
        }

        //  Validar la contraseña encriptada usando bcrypt
        const validPassword = await bcrypt.compare(password, usuario.password);
        if (!validPassword) {
            return res.status(400).json({ error: "La contraseña es incorrecta" });
        }

        //  Generar el Token de seguridad (JWT)
        const token = jwt.sign(
            { id: usuario._id, rol: usuario.rol }, 
            'SECRETO_IPN', 
            { expiresIn: '24h' }
        );

        //  Enviar respuesta al frontend (Incluyendo el ID para que las ventas funcionen)
        res.json({ 
            token, 
            rol: usuario.rol, 
            nombre: usuario.nombre, 
            id: usuario._id // <--- Esto es lo que permite que el vendedorId no sea undefined
        });

    } catch (error) {
        res.status(500).json({ error: "Error interno del servidor" });
    }
});

const Sale = require('./models/Sale');

app.post('/api/ventas', async (req, res) => {
    const { productos, total, vendedorId } = req.body;

    try {
        //  Crear el registro de la venta
        const nuevaVenta = new Sale({ productos, total, vendedorId });
        await nuevaVenta.save();

        //  Lógica de Negocio: Actualizar el stock de cada producto
        for (const item of productos) {
            await Product.findByIdAndUpdate(item.productoId, {
                $inc: { stock: -item.cantidad } // Resta la cantidad vendida
            });
        }

        res.status(201).json({ mensaje: "Venta realizada y stock actualizado" });
    } catch (error) {
        res.status(400).json({ error: "Error al procesar la venta" });
    }
});

app.get('/api/ventas', async (req, res) => {
    try {
        // Buscamos todas las ventas y las ordenamos por fecha (la más reciente primero)
        const ventas = await Sale.find().sort({ fecha: -1 });
        res.json(ventas);
    } catch (error) {
        console.error("Error al obtener ventas:", error);
        res.status(500).json({ error: "No se pudo cargar el historial de ventas" });
    }
});

// Iniciar servidor
app.listen(5000, () => console.log("Servidor corriendo en puerto 5000"));