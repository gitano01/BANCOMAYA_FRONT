pipeline {
    agent any
    options {
        timeout(time: 60, unit: 'MINUTES')
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10', artifactNumToKeepStr: '2'))
    }
    environment { NG_CLI_ANALYTICS = 'false' }
    stages {
        stage('Dependencias') {
            steps { sh 'npm ci --no-audit --no-fund' }
        }
        stage('Compilar') {
            steps {
                sh 'npm run build'
                archiveArtifacts artifacts: 'dist/**', fingerprint: true
            }
        }
        stage('Desplegar') {
            when { anyOf { branch 'develop'; branch 'qa'; branch 'uat'; branch 'main' } } // un ambiente por rama
            steps {
                sh '''
                    curl -sS --no-buffer --max-time 2700 -X POST \
                      "http://desplegador:8070/desplegar/banco-maya-front?rama=$BRANCH_NAME&commit=$GIT_COMMIT" | tee despliegue.log
                    tail -n 1 despliegue.log | grep -qx "RESULTADO: OK"
                '''
            }
        }
    }
    post {
        always { // correo a quien subió el commit
            sh """
                curl -sS --max-time 60 -X POST "http://desplegador:8070/avisar/banco-maya-front?rama=${env.BRANCH_NAME}&commit=${env.GIT_COMMIT}&resultado=${currentBuild.currentResult}&numero=${env.BUILD_NUMBER}" || true
            """
        }
    }
}
