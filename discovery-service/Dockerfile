# Build context: корінь репозиторію (потрібен для multi-module Maven reactor)
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY . .
RUN mvn -q -pl discovery-service -am package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /workspace/discovery-service/target/discovery-service.jar app.jar
EXPOSE 8761
ENTRYPOINT ["java", "-jar", "app.jar"]
