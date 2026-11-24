FROM php:8.5-apache
WORKDIR /var/www/html
RUN a2enmod rewrite
RUN apt-get update && apt-get install -y unzip libzip-dev git
RUN docker-php-ext-install pdo pdo_mysql mysqli zip
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY composer.json ./
RUN composer install --no-dev --optimize-autoloader
COPY public ./public
COPY src ./src
RUN sed -i 's|DocumentRoot.*|DocumentRoot /var/www/html/public|' /etc/apache2/sites-enabled/000-default.conf
RUN printf '<Directory /var/www/html/public>\nAllowOverride All\nRequire all granted\n</Directory>\n' >> /etc/apache2/apache2.conf
