import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CATEGORY_ITEMS } from '../config/categories';
import { CLAY, clayShadow } from '../theme/clay';
import { ClayButton, ClayCard } from './ClayUI';

const HELPING_SCENES = [
  {
    image: require('../../assets/welcome-hero.jpg'),
    caption: 'Helping carry groceries',
  },
  {
    image: require('../../assets/welcome-hero-2.jpg'),
    caption: 'Delivering medicines to doorstep',
  },
  {
    image: require('../../assets/welcome-hero-3.jpg'),
    caption: 'Plant care & neighbourhood help',
  },
];

const CATEGORY_EXAMPLES = {
  Delivery: 'Pick up medicines, keys, or parcels nearby',
  Cleaning: 'Help tidy a room, balcony, or garden',
  Moving: 'Carry boxes, bags, or light furniture',
  Shopping: 'Buy groceries or daily items from market',
  'Tech Help': 'Help with phone, Wi-Fi, or laptop setup',
  Other: 'Any small, safe neighbourhood favour',
};

export default function AboutHelpCircleModal({ visible, onClose }) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={[styles.sheet, clayShadow(12)]}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetContent}
          >
            <View style={styles.headerRow}>
              <Text style={styles.title}>What is HelpCircle?</Text>
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [
                  styles.closeBtn,
                  clayShadow(pressed ? 2 : 5),
                  pressed && { transform: [{ translateY: 1 }] },
                ]}
              >
                <View style={styles.crossWrap}>
                  <View style={[styles.crossBar, styles.crossA]} />
                  <View style={[styles.crossBar, styles.crossB]} />
                </View>
              </Pressable>
            </View>
            <Text style={styles.intro}>
              HelpCircle connects neighbours in your area so you can get small
              daily tasks done or earn money by helping people around you.
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sceneRow}
            >
              {HELPING_SCENES.map((scene, idx) => (
                <View key={idx} style={[styles.sceneCard, clayShadow(4)]}>
                  <Image
                    source={scene.image}
                    style={styles.sceneImage}
                    resizeMode="cover"
                  />
                  <Text style={styles.sceneCaption}>{scene.caption}</Text>
                </View>
              ))}
            </ScrollView>

            <ClayCard tint="#E2F6EE" style={styles.modesCard}>
              <Text style={styles.cardHeading}>Two Simple Modes, One Account</Text>
              <Text style={styles.modeLine}>
                • <Text style={styles.bold}>Need Help:</Text> Post your task,
                set your amount, pick one person from requests, and chat/call.
              </Text>
              <Text style={styles.modeLine}>
                • <Text style={styles.bold}>Help & Earn:</Text> Find nearby
                tasks, send a request, complete the job, and get paid directly
                in cash or UPI.
              </Text>
            </ClayCard>

            <ClayCard style={styles.examplesCard}>
              <Text style={styles.cardHeading}>What You Can Ask or Do</Text>
              {CATEGORY_ITEMS.map((cat, idx) => (
                <View
                  key={cat.name}
                  style={[
                    styles.catRow,
                    idx === CATEGORY_ITEMS.length - 1 && { marginBottom: 0 },
                  ]}
                >
                  <Image
                    source={cat.image}
                    style={styles.catIcon}
                    resizeMode="cover"
                  />
                  <View style={styles.catBody}>
                    <Text style={styles.catName}>{cat.name}</Text>
                    <Text style={styles.catDesc}>
                      {CATEGORY_EXAMPLES[cat.name] || ''}
                    </Text>
                  </View>
                </View>
              ))}
            </ClayCard>

            <Text style={styles.promise}>
              No commission. No hidden fees. Just people helping people! ❤️
            </Text>

            <ClayButton title="Got It" onPress={onClose} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(19, 42, 36, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    backgroundColor: CLAY.bg,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 2,
    borderTopColor: '#FFFFFF',
  },
  sheetContent: {
    padding: 20,
    paddingBottom: 30,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  title: {
    fontSize: 23,
    fontWeight: '900',
    color: CLAY.text,
    flex: 1,
    marginRight: 10,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 14,
    backgroundColor: CLAY.coral,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomWidth: 3,
    borderRightWidth: 2,
    borderTopColor: '#F37A7A',
    borderLeftColor: '#F37A7A',
    borderBottomColor: CLAY.coralLip,
    borderRightColor: CLAY.coralLip,
  },
  crossWrap: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossBar: {
    position: 'absolute',
    width: 14,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  crossA: {
    transform: [{ rotate: '45deg' }],
  },
  crossB: {
    transform: [{ rotate: '-45deg' }],
  },
  intro: {
    fontSize: 14,
    lineHeight: 20,
    color: CLAY.textMuted,
    marginBottom: 14,
  },
  sceneRow: {
    paddingBottom: 14,
  },
  sceneCard: {
    width: 144,
    backgroundColor: CLAY.surface,
    borderRadius: 22,
    padding: 6,
    marginRight: 10,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomWidth: 3.5,
    borderRightWidth: 2,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: CLAY.bevelBottom,
    borderRightColor: CLAY.bevelRight,
  },
  sceneImage: {
    width: '100%',
    height: 118,
    borderRadius: 16,
  },
  sceneCaption: {
    fontSize: 11.5,
    fontWeight: '700',
    color: CLAY.text,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 2,
  },
  modesCard: {
    marginBottom: 12,
    padding: 14,
  },
  cardHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: CLAY.text,
    marginBottom: 8,
  },
  modeLine: {
    fontSize: 13,
    lineHeight: 19,
    color: CLAY.text,
    marginBottom: 6,
  },
  bold: {
    fontWeight: '800',
    color: CLAY.primaryLip,
  },
  examplesCard: {
    marginBottom: 12,
    padding: 14,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  catIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    marginRight: 12,
  },
  catBody: {
    flex: 1,
  },
  catName: {
    fontSize: 14,
    fontWeight: '800',
    color: CLAY.text,
  },
  catDesc: {
    fontSize: 12.5,
    color: CLAY.textMuted,
  },
  promise: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '800',
    color: CLAY.primaryLip,
    marginBottom: 14,
  },
});
