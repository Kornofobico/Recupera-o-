import { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TouchableOpacity } from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true,
    shouldPlaySound: true, shouldSetBadge: false,
  }),
});

const HORAS = ['07:30', '08:20', '09:05', '10:00', '10:50', '11:30'];
// Segunda a sexta
const TURMAS = {
  91: ['Hist Hist Port Ciên PV', 'Esp Mat Mat Port Geo', 'Port Port Artes Ciên Ciên', 'Port Ingl Mat Mat EnsRel', 'Mat EdFis EdFis Geo Artes'],
  93: ['Mat Mat Ciên EnsRel EdFis', 'Hist Hist Port Esp Mat', 'Geo Geo Port Port Artes', 'Mat Mat Ingl Port Port', 'EdFis Artes PV Ciên Ciên'],
  95: ['Hist Hist EdFis EdFis Ciên', 'Port Mat Mat Mat Ingl', 'Ciên Ciên Esp EnsRel Port', 'Port Port Port PV Artes', 'Geo Geo Artes Mat Mat'],
};
const NOMES = { Mat: 'Matemática', Ciên: 'Ciências', Esp: 'Espanhol', Port: 'Português', Ingl: 'Inglês', Hist: 'História', PV: 'Projeto de Vida', EdFis: 'Educação Física', Geo: 'Geografia', EnsRel: 'Ensino Religioso', Artes: 'Artes' };
const ALUNOS = [
  { nome: 'Cleber', turma: 91, materias: null }, // null = todas
  { nome: 'João', turma: 93, materias: ['Mat', 'Ciên', 'Esp'] },
  { nome: 'Victor', turma: 93, materias: ['Mat', 'Ciên', 'Esp', 'Port'] },
  { nome: 'Thiarli', turma: 95, materias: ['Mat', 'Ciên', 'Esp', 'Ingl'] },
  { nome: 'Davi', turma: 95, materias: ['Mat', 'Ingl', 'Hist'] },
];
const DIAS = [7, 8, 9, 10, 11, 14]; // dezembro de 2026

const data = (dia, hora) => {
  const [h, m] = hora.split(':').map(Number);
  return new Date(2026, 11, dia, h, m);
};

function avisos(aluno) {
  const lista = [];
  DIAS.forEach((dia) => {
    const aulas = TURMAS[aluno.turma][new Date(2026, 11, dia).getDay() - 1].split(' ');
    const rec = aulas.map((a, i) => (!aluno.materias || aluno.materias.includes(a) ? i : -1)).filter((i) => i >= 0);
    const add = (i, texto) => lista.push({ dia, hora: HORAS[i], quando: data(dia, HORAS[i]), texto });
    if (!rec.length) return add(0, `🏠 ${aluno.nome}, você não tem recuperação hoje`);
    if (rec[0] > 0) add(0, `⏳ ${aluno.nome}, sua primeira recuperação hoje é às ${HORAS[rec[0]]}`);
    const fim = rec[rec.length - 1];
    for (let i = rec[0]; i <= fim; i++) {
      if (rec.includes(i)) add(i, `📝 ${aluno.nome}, recuperação de ${NOMES[aulas[i]]} neste período`);
      else if (rec.includes(i - 1)) add(i, `⏳ ${aluno.nome}, fique no pátio. Volta às ${HORAS[rec.find((j) => j > i)]}`);
    }
    add(fim + 1, `🏠 ${aluno.nome}, não há mais recuperação hoje, pode ir embora`);
  });
  return lista;
}

async function agendar(aluno) {
  await Notifications.setNotificationChannelAsync('rec', {
    name: 'Recuperação', importance: Notifications.AndroidImportance.MAX,
  });
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return false;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const a of avisos(aluno)) {
    if (a.quando <= new Date()) continue;
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Recuperação', body: a.texto },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: a.quando, channelId: 'rec' },
    });
  }
  return true;
}

export default function App() {
  const [nome, setNome] = useState(null);
  const aluno = ALUNOS.find((a) => a.nome === nome);

  useEffect(() => { AsyncStorage.getItem('nome').then(setNome); }, []);

  async function escolher(a) {
    try {
      if (!(await agendar(a))) return Alert.alert('Ative as notificações do app');
      await AsyncStorage.setItem('nome', a.nome);
      setNome(a.nome);
      Alert.alert('Pronto!', `Avisos de ${a.nome} agendados.`);
    } catch (e) {
      Alert.alert('Erro', String(e));
    }
  }

  return (
    <ScrollView style={{ backgroundColor: '#111' }} contentContainerStyle={{ padding: 20, paddingTop: 60 }}>
      <Text style={estilo.titulo}>Quem é você?</Text>
      {ALUNOS.map((a) => (
        <TouchableOpacity key={a.nome} onPress={() => escolher(a)} style={[estilo.botao, nome === a.nome && { backgroundColor: '#e65100' }]}>
          <Text style={estilo.texto}>{a.nome} ({a.turma})</Text>
        </TouchableOpacity>
      ))}
      {aluno && <Text style={estilo.titulo}>Seus avisos</Text>}
      {aluno && avisos(aluno).map((a, i) => (
        <Text key={i} style={[estilo.texto, { marginBottom: 12 }]}>{a.dia}/12 {a.hora}  {a.texto}</Text>
      ))}
    </ScrollView>
  );
}

const estilo = {
  titulo: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginVertical: 12 },
  botao: { backgroundColor: '#333', padding: 16, borderRadius: 10, marginBottom: 8 },
  texto: { color: '#fff', fontSize: 16 },
};
