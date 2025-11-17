import React, { useState, useEffect, useLayoutEffect } from 'react';
import { 
  StyleSheet, Text, View, FlatList, TextInput, TouchableOpacity, 
  Alert, ScrollView, KeyboardAvoidingView, Platform 
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';

// --- CẤU HÌNH CHUNG ---
const TAGS = ["Work", "Personal", "Study", "Important"];
const Stack = createStackNavigator();

// --- MÀN HÌNH 1: DANH SÁCH GHI CHÚ ---
function NotesListScreen({ navigation, route }) {
  const [notes, setNotes] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [filterTag, setFilterTag] = useState(null);

  useEffect(() => {
    if (route.params?.updatedNote) {
      const newNote = route.params.updatedNote;
      setNotes(prevNotes => {
        const currentNotes = prevNotes || [];
        const index = currentNotes.findIndex(n => n.id === newNote.id);
        let updatedList;
        if (index > -1) {
          updatedList = [...currentNotes];
          updatedList[index] = newNote;
        } else {
          updatedList = [newNote, ...currentNotes];
        }
        return sortNotes(updatedList);
      });
      navigation.setParams({ updatedNote: null });
    }
  }, [route.params?.updatedNote]);

  const handleDeleteNote = (id) => {
    Alert.alert("Xác nhận", "Bạn có chắc muốn xóa?", [
      { text: "Hủy", style: "cancel" },
      { text: "Xóa", style: 'destructive', onPress: () => setNotes(prev => prev.filter(n => n.id !== id)) }
    ]);
  };

  const togglePin = (id) => {
    setNotes(prev => {
      const updated = prev.map(n => n.id === id ? { ...n, isPinned: !n.isPinned } : n);
      return sortNotes(updated);
    });
  };

  const sortNotes = (list) => {
    return [...list].sort((a, b) => (b.isPinned === a.isPinned ? 0 : b.isPinned ? 1 : -1));
  };

  const filteredNotes = notes.filter(note => {
    const title = note.title || '';
    const tags = note.tags || [];
    const matchTitle = title.toLowerCase().includes(searchText.toLowerCase());
    const matchTag = filterTag ? tags.includes(filterTag) : true;
    return matchTitle && matchTag;
  });

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={[styles.card, item.isPinned && styles.cardPinned]}
      onPress={() => navigation.navigate('AddEditNote', { note: item })}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle} numberOfLines={1}>{item.title || '(Không tiêu đề)'}</Text>
        <TouchableOpacity onPress={() => togglePin(item.id)}>
          <MaterialIcons name="push-pin" size={20} color={item.isPinned ? "#e74c3c" : "#ccc"} />
        </TouchableOpacity>
      </View>
      <Text style={styles.cardContent} numberOfLines={2}>{item.content || ''}</Text>
      <View style={styles.cardFooter}>
        <Text style={styles.dateText}>{item.date}</Text>
        <View style={{flexDirection:'row'}}>
             {(item.tags || []).map(t => (
                 <Text key={t} style={styles.miniTag}>{t}</Text>
             ))}
        </View>
        <TouchableOpacity onPress={() => handleDeleteNote(item.id)}>
          <Ionicons name="trash-outline" size={20} color="red" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" />
        <TextInput 
          style={styles.searchInput}
          placeholder="Tìm kiếm..."
          value={searchText}
          onChangeText={setSearchText}
        />
      </View>
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity 
            style={[styles.chip, filterTag === null && styles.chipSelected]}
            onPress={() => setFilterTag(null)}
          >
            <Text style={[styles.chipText, filterTag === null && styles.chipTextSelected]}>All</Text>
          </TouchableOpacity>
          {TAGS.map(tag => (
            <TouchableOpacity 
              key={tag}
              style={[styles.chip, filterTag === tag && styles.chipSelected]}
              onPress={() => setFilterTag(tag === filterTag ? null : tag)}
            >
              <Text style={[styles.chipText, filterTag === tag && styles.chipTextSelected]}>{tag}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={filteredNotes}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 80 }}
        ListEmptyComponent={<Text style={styles.emptyText}>Chưa có ghi chú nào. Bấm + để thêm.</Text>}
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AddEditNote')}>
        <Ionicons name="add" size={30} color="white" />
      </TouchableOpacity>
    </View>
  );
}

// --- MÀN HÌNH 2: THÊM/SỬA GHI CHÚ ---
function AddEditNoteScreen({ navigation, route }) {
  const originalNote = route.params?.note || null;
  const isEdit = !!originalNote;

  const [title, setTitle] = useState(originalNote?.title || '');
  const [content, setContent] = useState(originalNote?.content || '');
  const [selectedTags, setSelectedTags] = useState(originalNote?.tags || []);
  const [textStyle, setTextStyle] = useState({ bold: false, italic: false, underline: false });

  useLayoutEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Sửa ghi chú' : 'Thêm ghi chú' });
  }, [navigation, isEdit]);

  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSave = () => {
    const newNote = {
      id: originalNote?.id || Date.now().toString(),
      title: title.trim(),
      content: content.trim(),
      tags: selectedTags,
      isPinned: originalNote?.isPinned || false,
      date: new Date().toISOString().split('T')[0],
    };
    
    navigation.navigate({
      name: 'NotesList',
      params: { updatedNote: newNote },
      merge: true,
    });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
      <ScrollView style={styles.formContainer}>
        <Text style={styles.label}>Tiêu đề:</Text>
        <TextInput style={styles.input} placeholder="Nhập tiêu đề..." value={title} onChangeText={setTitle} />
        
        <Text style={styles.label}>Tags:</Text>
        <View style={styles.tagsWrapper}>
          {TAGS.map(tag => (
            <TouchableOpacity 
              key={tag} 
              style={[styles.checkbox, selectedTags.includes(tag) && styles.checkboxSelected]}
              onPress={() => toggleTag(tag)}
            >
              <Text style={[styles.checkboxText, selectedTags.includes(tag) && styles.checkboxTextSelected]}>{tag}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.richToolbar}>
          <TouchableOpacity onPress={() => setTextStyle(p => ({...p, bold: !p.bold}))} style={styles.toolBtn}><Text style={{fontWeight:'bold'}}>B</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setTextStyle(p => ({...p, italic: !p.italic}))} style={styles.toolBtn}><Text style={{fontStyle:'italic'}}>I</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setTextStyle(p => ({...p, underline: !p.underline}))} style={styles.toolBtn}><Text style={{textDecorationLine:'underline'}}>U</Text></TouchableOpacity>
        </View>

        <Text style={styles.label}>Nội dung:</Text>
        <TextInput 
          style={[
            styles.inputArea, 
            textStyle.bold && { fontWeight: 'bold' },
            textStyle.italic && { fontStyle: 'italic' },
            textStyle.underline && { textDecorationLine: 'underline' }
          ]} 
          placeholder="Nhập nội dung..." multiline textAlignVertical="top" value={content} onChangeText={setContent}
        />
      </ScrollView>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>{isEdit ? "CẬP NHẬT" : "LƯU"}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

// --- MAIN APP ---
export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="NotesList">
        <Stack.Screen name="NotesList" component={NotesListScreen} options={{ title: 'Notes Pro' }} />
        <Stack.Screen name="AddEditNote" component={AddEditNoteScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', margin: 10, padding: 10, borderRadius: 8, elevation: 2 },
  searchInput: { marginLeft: 10, flex: 1 },
  filterContainer: { marginBottom: 10, paddingHorizontal: 10, height: 40 },
  chip: { paddingHorizontal: 15, paddingVertical: 6, borderRadius: 20, backgroundColor: '#e0e0e0', marginRight: 8, justifyContent:'center' },
  chipSelected: { backgroundColor: '#007AFF' },
  chipText: { color: '#333' },
  chipTextSelected: { color: 'white', fontWeight: 'bold' },
  card: { backgroundColor: 'white', marginHorizontal: 10, marginBottom: 10, padding: 15, borderRadius: 8, elevation: 2, borderLeftWidth: 5, borderLeftColor: 'transparent' },
  cardPinned: { borderLeftColor: '#e74c3c', backgroundColor: '#fffdf0' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', flex: 1, marginRight: 10 },
  cardContent: { color: '#555', marginBottom: 10 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateText: { fontSize: 12, color: '#999' },
  miniTag: { fontSize:10, backgroundColor:'#eee', padding:2, marginRight:4, borderRadius:4, color:'#555'},
  fab: { position: 'absolute', right: 20, bottom: 20, backgroundColor: '#007AFF', width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 5 },
  emptyText: { textAlign: 'center', marginTop: 20, color: '#999' },
  formContainer: { flex: 1, padding: 15 },
  label: { fontWeight: 'bold', marginTop: 10, marginBottom: 5 },
  input: { backgroundColor: 'white', padding: 10, borderRadius: 5, borderWidth: 1, borderColor: '#ddd' },
  inputArea: { backgroundColor: 'white', padding: 10, borderRadius: 5, borderWidth: 1, borderColor: '#ddd', height: 200 },
  tagsWrapper: { flexDirection: 'row', flexWrap: 'wrap' },
  checkbox: { padding: 8, borderWidth: 1, borderColor: '#007AFF', borderRadius: 20, marginRight: 10, marginBottom: 10 },
  checkboxSelected: { backgroundColor: '#007AFF' },
  checkboxText: { color: '#007AFF' },
  checkboxTextSelected: { color: 'white' },
  richToolbar: { flexDirection:'row', backgroundColor:'#eee', padding:5, borderRadius:5, marginVertical:5 },
  toolBtn: { width: 30, height: 30, justifyContent:'center', alignItems:'center', marginRight:5, backgroundColor:'white', borderRadius:3 },
  footer: { padding: 15, backgroundColor: 'white', borderTopWidth: 1, borderTopColor: '#eee' },
  saveButton: { backgroundColor: '#007AFF', padding: 15, borderRadius: 8, alignItems: 'center' },
  saveButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});