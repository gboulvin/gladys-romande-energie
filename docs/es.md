# Romande Energie

Tarifas y consumo de su área de cliente Romande Energie en Gladys (Suiza, nube).

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Romande Energie** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración**, introduzca el correo y la contraseña de su área de cliente Romande Energie y el intervalo de actualización (mínimo 15 minutos, una hora por defecto). **Probar la conexión** los comprueba. Las credenciales solo se envían a Romande Energie.

## Dispositivos

El dispositivo **Romande Energie** aparece en la pestaña Descubrimiento. Contiene las tarifas alta y baja (CHF/kWh), el consumo total y el consumo diario (kWh), actualizados en el intervalo elegido.

## Escenas y paneles

- **Disparador «Tarifa modificada»**: se emite cuando la tarifa alta o baja difiere de la lectura anterior (variables: tarifas nuevas y anteriores).
- **Acción «Actualizar los datos de Romande Energie»**: lee el área de cliente ahora y devuelve tarifas y consumo.
- **Widget «Romande Energie»**: tarifas, consumo diario, estado del área de cliente y botón de actualizar.

## Límites

Romande Energie no publica una API pública: la integración lee el servicio web del área de cliente, que puede cambiar sin previo aviso. Solo afecta a clientes suizos.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-romande-energie/issues).
