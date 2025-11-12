# 🏠 Inmobiliaria Steva IA


> Plataforma inmobiliaria moderna con análisis avanzado e integración de inteligencia artificial para gestión, visualización y análisis de propiedades.

## ✨ Características Principales

- 🏡 **Gestión de Propiedades**: CRUD completo de propiedades inmobiliarias
- 🤖 **Análisis con IA**: Integración de machine learning para análisis predictivo
- 📊 **Dashboard Interactivo**: Visualización en tiempo real con React
- 🔍 **Búsqueda Avanzada**: Filtros y búsqueda inteligente de propiedades
- 📱 **Interfaz Responsiva**: Diseño mobile-friendly
- ⚡ **API RESTful**: Backend escalable y moderno

## 🛠️ Stack Tecnológico

### Backend
- **Framework**: FastAPI / Django
- **Lenguaje**: Python 3.8+
- **Base de Datos**: PostgreSQL / SQLite
- **ORM**: SQLAlchemy / Django ORM

### Frontend
- **Biblioteca**: React 18+
- **Gestor de Estado**: Redux / Context API
- **Estilos**: Tailwind CSS / CSS Modules
- **Peticiones HTTP**: Axios / Fetch API

## 📋 Requisitos Previos

- Node.js >= 16.x y npm >= 8.x
- Python >= 3.8
- pip o conda
- (Opcional) PostgreSQL para base de datos

## 🚀 Guía de Instalación

### 1. Clonar el Repositorio

```bash
git clone https://github.com/tu-usuario/inmobiliariaStevanIA.git
cd inmobiliariaStevanIA
```

### 2. Configurar Backend

```bash
# Acceder al directorio backend
cd stevanbackend/backend

# Crear y activar entorno virtual
python -m venv venv

# Activar entorno virtual
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Instalar dependencias
pip install -r ../requirements.txt

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales

# Inicia el servidor
uvicorn main:app --reload
# El backend estará disponible en http://localhost:8000
```

### 3. Configurar Frontend

```bash
# Acceder al directorio frontend (en nueva terminal)
cd stevanbackend

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env si es necesario

# Iniciar servidor de desarrollo
npm start
# El frontend estará disponible en http://localhost:3000
```

## 📖 Estructura del Proyecto

```
inmobiliariaStevanIA/
│
├── stevanbackend/
│   ├── backend/           # Backend Python (API, lógica de negocio, utils)
│   ├── src/               # Frontend React (componentes, servicios, vistas)
│   ├── package.json       # Configuración frontend
│   ├── requirements.txt   # Dependencias backend
│   └── ...
├── .gitignore
├── README.md
```

---

## Requisitos
- Node.js >= 16.x y npm >= 8.x
- Python >= 3.8
- pip
- (Opcional) virtualenv

---

## Inicialización del Backend

1. Accede al backend:
   ```sh
   cd stevanbackend/backend
   ```
2. (Opcional) Crea y activa un entorno virtual:
   ```sh
   python -m venv venv
   # Windows:
   venv\Scripts\activate
   # Mac/Linux:
   source venv/bin/activate
   ```
3. Instala dependencias:
   ```sh
   pip install -r ../requirements.txt
   ```
4. Configura variables de entorno (.env si aplica).
5. Inicia el backend (ejemplo FastAPI):
   ```sh
   uvicorn main:app --reload
   ```
   O para Django:
   ```sh
   python manage.py runserver
   ```

---

## Inicialización del Frontend

1. Accede al frontend:
   ```sh
   cd stevanbackend
   ```
2. Instala dependencias:
   ```sh
   npm install
   ```
3. Configura variables de entorno (.env si aplica).
4. Inicia React:
   ```sh
   npm start
   ```
5. Accede a http://localhost:3000

---


## Scripts Útiles
- **Frontend**:
  - `npm start`: Servidor de desarrollo React
  - `npm run build`: Build de producción
- **Backend**:
  - `uvicorn main:app --reload` (FastAPI)
  - `python manage.py runserver` (Django)

---

## Carpeta `InfoNuevasaPIS`

Esta carpeta contiene información relevante sobre APIs adicionales que pueden ser incorporadas al proyecto. Incluye:

- **ListaApis.md**: Documentación detallada sobre nuevas APIs disponibles, sus endpoints, parámetros y ejemplos de uso.
- **TestApis.ipynb**: Notebooks con ejemplos prácticos y pruebas de integración para facilitar la incorporación de nuevas APIs al backend o frontend.


